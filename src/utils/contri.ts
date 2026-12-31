import { ContriGroup, ExpenseCategory } from '../types';

export interface MemberBalance {
  memberId: string;
  name: string;
  color: string;
  upiId?: string;
  totalPaid: number;
  fairShare: number;
  settledSent: number;
  settledReceived: number;
  netBalance: number; // + means gets back, - means owes
}

export interface SettlementTransfer {
  fromMemberId: string;
  fromName: string;
  toMemberId: string;
  toName: string;
  toUpiId?: string;
  amount: number;
}

export const CATEGORY_COLORS: Record<ExpenseCategory, string> = {
  Stay: '#312E81',
  Transport: '#F43F5E',
  'Food & Drinks': '#F59E0B',
  Activities: '#10B981',
  Shopping: '#7C3AED',
  Misc: '#0EA5E9',
};

export function formatMoney(
  amountInInr: number,
  currency: 'INR' | 'USD' = 'INR',
  usdRate = 84
): string {
  const val = currency === 'USD' ? amountInInr / usdRate : amountInInr;
  const rounded = Math.round(val);
  if (currency === 'USD') {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      maximumFractionDigits: 0,
    }).format(rounded);
  }
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(rounded);
}

export function calculateGroupBalances(group: ContriGroup): {
  totalSpent: number;
  totalSettled: number;
  balances: MemberBalance[];
  transfers: SettlementTransfer[];
  categoryTotals: { category: ExpenseCategory; total: number; color: string }[];
} {
  const paidMap: Record<string, number> = {};
  const shareMap: Record<string, number> = {};
  const sentMap: Record<string, number> = {};
  const recvMap: Record<string, number> = {};
  const catMap: Record<string, number> = {};

  group.members.forEach((m) => {
    paidMap[m.id] = 0;
    shareMap[m.id] = 0;
    sentMap[m.id] = 0;
    recvMap[m.id] = 0;
  });

  let totalSpent = 0;
  for (const exp of group.expenses) {
    totalSpent += exp.amount;
    paidMap[exp.paidBy] = (paidMap[exp.paidBy] || 0) + exp.amount;
    catMap[exp.category] = (catMap[exp.category] || 0) + exp.amount;
    for (const split of exp.splits) {
      shareMap[split.memberId] = (shareMap[split.memberId] || 0) + split.amount;
    }
  }

  let totalSettled = 0;
  for (const s of group.settlements) {
    totalSettled += s.amount;
    sentMap[s.fromMemberId] = (sentMap[s.fromMemberId] || 0) + s.amount;
    recvMap[s.toMemberId] = (recvMap[s.toMemberId] || 0) + s.amount;
  }

  const balances: MemberBalance[] = group.members.map((m) => {
    const totalPaid = Math.round((paidMap[m.id] || 0) * 100) / 100;
    const fairShare = Math.round((shareMap[m.id] || 0) * 100) / 100;
    const settledSent = Math.round((sentMap[m.id] || 0) * 100) / 100;
    const settledReceived = Math.round((recvMap[m.id] || 0) * 100) / 100;
    // Net balance: if positive, group owes them; if negative, they owe group
    const netBalance = Math.round(totalPaid - fairShare + settledSent - settledReceived);
    return {
      memberId: m.id,
      name: m.name,
      color: m.color,
      upiId: m.upiId,
      totalPaid,
      fairShare,
      settledSent,
      settledReceived,
      netBalance,
    };
  });

  // Greedy minimum-transactions debt simplification
  const creditors = balances
    .filter((b) => b.netBalance > 1)
    .map((b) => ({ ...b, rem: b.netBalance }))
    .sort((a, b) => b.rem - a.rem);

  const debtors = balances
    .filter((b) => b.netBalance < -1)
    .map((b) => ({ ...b, rem: Math.abs(b.netBalance) }))
    .sort((a, b) => b.rem - a.rem);

  const transfers: SettlementTransfer[] = [];
  let i = 0;
  let j = 0;
  while (i < debtors.length && j < creditors.length) {
    const d = debtors[i];
    const c = creditors[j];
    const amt = Math.round(Math.min(d.rem, c.rem));
    if (amt > 0) {
      transfers.push({
        fromMemberId: d.memberId,
        fromName: d.name,
        toMemberId: c.memberId,
        toName: c.name,
        toUpiId: c.upiId,
        amount: amt,
      });
    }
    d.rem -= amt;
    c.rem -= amt;
    if (d.rem <= 1) i++;
    if (c.rem <= 1) j++;
  }

  const categoryTotals = (Object.keys(CATEGORY_COLORS) as ExpenseCategory[])
    .map((cat) => ({
      category: cat,
      total: Math.round(catMap[cat] || 0),
      color: CATEGORY_COLORS[cat],
    }))
    .filter((c) => c.total > 0)
    .sort((a, b) => b.total - a.total);

  return { totalSpent: Math.round(totalSpent), totalSettled: Math.round(totalSettled), balances, transfers, categoryTotals };
}

export function buildWhatsAppContriText(
  group: ContriGroup,
  shareUrl: string,
  currency: 'INR' | 'USD' = 'INR',
  usdRate = 84
): string {
  const { totalSpent, transfers } = calculateGroupBalances(group);
  const lines = [
    `${group.emoji} *${group.name}* — Yatra Saathi Contri Update`,
    `Total Spent: ${formatMoney(totalSpent, currency, usdRate)} (${group.members.length} travelers)`,
    '',
  ];
  if (transfers.length === 0) {
    lines.push('✅ Everyone is fully settled!');
  } else {
    lines.push('*Pending Settlements:*');
    transfers.forEach((t) => {
      const upi = t.toUpiId ? ` (UPI: ${t.toUpiId})` : '';
      lines.push(`• ${t.fromName} → ${t.toName}: ${formatMoney(t.amount, currency, usdRate)}${upi}`);
    });
  }
  lines.push('', `View live split: ${shareUrl}`);
  return lines.join('\n');
}

export function exportContriCsv(group: ContriGroup): void {
  const memberName = (id: string) => group.members.find((m) => m.id === id)?.name || 'Unknown';
  const rows = [
    ['Date', 'Title', 'Category', 'Paid By', 'Amount (INR)', 'Split Type', 'Split Details', 'Notes'],
    ...group.expenses.map((e) => [
      e.date,
      `"${e.title.replace(/"/g, '""')}"`,
      e.category,
      memberName(e.paidBy),
      String(e.amount),
      e.splitType,
      `"${e.splits.map((s) => `${memberName(s.memberId)}: ${s.amount}`).join('; ')}"`,
      `"${(e.notes || '').replace(/"/g, '""')}"`,
    ]),
  ];
  const csv = rows.map((r) => r.join(',')).join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${group.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-contri.csv`;
  a.click();
  URL.revokeObjectURL(url);
}
