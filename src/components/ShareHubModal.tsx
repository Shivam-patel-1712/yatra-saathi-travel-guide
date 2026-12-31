import React, { useState } from 'react';
import {
  X,
  Copy,
  Check,
  Share2,
  Globe,
  MessageSquare,
  Wallet,
  QrCode,
  ExternalLink,
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { ContriGroup } from '../types';
import { buildContriShareLink, buildUserShareLink, copyText } from '../utils/share';
import { buildWhatsAppContriText } from '../utils/contri';

interface ShareHubModalProps {
  open: boolean;
  onClose: () => void;
  contriGroups: ContriGroup[];
  activeContriId?: string;
  currency: 'INR' | 'USD';
  usdRate: number;
  shareNote: string;
  onNotify: (msg: string, tone?: 'success' | 'info') => void;
}

export const ShareHubModal: React.FC<ShareHubModalProps> = ({
  open,
  onClose,
  contriGroups,
  activeContriId,
  currency,
  usdRate,
  shareNote,
  onNotify,
}) => {
  const [selectedGroupId, setSelectedGroupId] = useState<string>(
    activeContriId || contriGroups[0]?.id || ''
  );
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [qrTarget, setQrTarget] = useState<'user' | 'chat' | 'contri'>('user');

  if (!open) return null;

  const group =
    contriGroups.find((g) => g.id === selectedGroupId) || contriGroups[0] || null;

  const userLink = buildUserShareLink('explore');
  const chatLink = buildUserShareLink('chat');
  const contriLink = group ? buildContriShareLink(group) : buildUserShareLink('contri');

  const qrUrl =
    qrTarget === 'chat' ? chatLink : qrTarget === 'contri' ? contriLink : userLink;

  const handleCopy = async (key: string, url: string, label: string) => {
    const ok = await copyText(url);
    if (ok) {
      setCopiedKey(key);
      onNotify(`${label} copied to clipboard!`);
      setTimeout(() => setCopiedKey(null), 1800);
    }
  };

  const handleWhatsAppUser = () => {
    const text = encodeURIComponent(`${shareNote}\n\n${userLink}`);
    window.open(`https://wa.me/?text=${text}`, '_blank', 'noopener');
  };

  const handleWhatsAppContri = () => {
    if (!group) return;
    const text = encodeURIComponent(buildWhatsAppContriText(group, contriLink, currency, usdRate));
    window.open(`https://wa.me/?text=${text}`, '_blank', 'noopener');
  };

  const cards = [
    {
      key: 'user',
      title: 'Travel Guide Link',
      desc: 'Invite friends to explore curated destinations, AI itineraries & local tips.',
      url: userLink,
      icon: Globe,
      badge: 'Public',
      badgeClass: 'bg-emerald-50 text-emerald-700',
    },
    {
      key: 'chat',
      title: 'Saathi AI Direct Link',
      desc: 'Opens right into the AI assistant for instant trip planning and packing lists.',
      url: chatLink,
      icon: MessageSquare,
      badge: 'Direct',
      badgeClass: 'bg-tealbrand-50 text-tealbrand-700',
    },
    {
      key: 'contri',
      title: 'Live Trip Contri Link',
      desc: group
        ? `Carries "${group.name}" balances & expenses right in the link — ready on any phone!`
        : 'Opens the Contri expense splitter.',
      url: contriLink,
      icon: Wallet,
      badge: 'Live Snapshot',
      badgeClass: 'bg-saffron-50 text-saffron-600',
    },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-tealbrand-900/60 p-4 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        className="animate-fadeUp relative flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-[28px] bg-white shadow-elevated"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-sand-200 px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="btn-indigo flex h-10 w-10 items-center justify-center rounded-2xl text-white">
              <Share2 className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-ink-900">Share Yatra Saathi</h2>
              <p className="text-xs text-ink-600">
                Copy links, send via WhatsApp, or scan a QR code on your phone
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-2 text-ink-600 transition hover:bg-sand-100 hover:text-ink-900"
            aria-label="Close share modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="grid gap-6 overflow-y-auto p-6 md:grid-cols-[1fr_220px]">
          <div className="space-y-3">
            {contriGroups.length > 0 && (
              <div className="flex items-center justify-between gap-3 rounded-2xl bg-sand-50 px-4 py-2.5 ring-1 ring-sand-200">
                <span className="text-xs font-semibold text-ink-600">Contri Group to share:</span>
                <select
                  value={group?.id || ''}
                  onChange={(e) => {
                    setSelectedGroupId(e.target.value);
                    setQrTarget('contri');
                  }}
                  className="rounded-lg border border-sand-200 bg-white px-2.5 py-1 text-xs font-semibold text-ink-900 outline-none focus:border-tealbrand-500"
                >
                  {contriGroups.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.emoji} {g.name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {cards.map((c) => {
              const Icon = c.icon;
              const isCopied = copiedKey === c.key;
              return (
                <div
                  key={c.key}
                  onClick={() => setQrTarget(c.key as 'user' | 'chat' | 'contri')}
                  className={`cursor-pointer rounded-2xl border p-3.5 transition ${
                    qrTarget === c.key
                      ? 'border-tealbrand-500 bg-tealbrand-50/45 shadow-sm'
                      : 'border-sand-200 bg-white hover:border-sand-300'
                  }`}
                >
                  <div className="flex items-start gap-2.5">
                    <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-sand-100 text-tealbrand-700">
                      <Icon className="h-4 w-4" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-sm font-bold text-ink-900">{c.title}</h3>
                        <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${c.badgeClass}`}>
                          {c.badge}
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs text-ink-600">{c.desc}</p>
                    </div>
                  </div>
                  <div className="mt-2.5 flex items-center gap-2">
                    <input
                      readOnly
                      value={c.url.length > 90 ? `${c.url.slice(0, 72)}…` : c.url}
                      className="min-w-0 flex-1 rounded-xl border border-sand-200 bg-sand-50 px-3 py-1.5 text-xs font-medium text-ink-600 outline-none"
                    />
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleCopy(c.key, c.url, c.title);
                      }}
                      className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-bold transition ${
                        isCopied
                          ? 'bg-emerald-600 text-white'
                          : 'bg-tealbrand-700 text-white hover:bg-tealbrand-600'
                      }`}
                    >
                      {isCopied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                      {isCopied ? 'Copied' : 'Copy'}
                    </button>
                  </div>
                </div>
              );
            })}

            <div className="flex flex-wrap gap-2 pt-2">
              <button
                type="button"
                onClick={handleWhatsAppUser}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-emerald-700"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                Share App on WhatsApp
              </button>
              {group && (
                <button
                  type="button"
                  onClick={handleWhatsAppContri}
                  className="btn-sunset inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-bold transition"
                >
                  <Wallet className="h-3.5 w-3.5" />
                  Send Contri Update
                </button>
              )}
            </div>
          </div>

          <div className="flex flex-col items-center justify-center rounded-2xl border border-sand-200 bg-sand-50 p-4 text-center">
            <div className="mb-2 inline-flex items-center gap-1.5 text-xs font-bold text-tealbrand-700">
              <QrCode className="h-3.5 w-3.5" />
              Scan {qrTarget.toUpperCase()} QR
            </div>
            <div className="rounded-2xl bg-white p-3 shadow-sm ring-1 ring-sand-200">
              <QRCodeSVG
                value={qrUrl.length > 900 ? buildUserShareLink('contri') : qrUrl}
                size={156}
                fgColor="#312E81"
                level="M"
              />
            </div>
            <p className="mt-3 text-[11px] leading-relaxed text-ink-600">
              {qrUrl.length > 900
                ? 'Large Contri snapshot shortened for QR scan — use Copy for the full snapshot link.'
                : 'Tap any card on the left to switch the QR preview.'}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
