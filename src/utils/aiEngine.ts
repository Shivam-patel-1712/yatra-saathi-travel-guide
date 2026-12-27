import {
  BotConfig,
  ChatCardAction,
  ChatMessage,
  Destination,
  KnowledgeBaseEntry,
} from '../types';
import { formatMoney } from './contri';

export interface AiReplyResult {
  message: ChatMessage;
  detectedDestination?: string;
  matchedKbId?: string;
  matchedKbQuestion?: string;
}

function uid(prefix: string) {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

function tonePrefix(tone: BotConfig['tone']): string {
  switch (tone) {
    case 'luxury':
      return 'Curated recommendation for a seamless journey: ';
    case 'backpacker':
      return 'Smart budget-traveler take: ';
    case 'concise':
      return '';
    case 'friendly':
    default:
      return '';
  }
}

function toneSignoff(tone: BotConfig['tone'], detailLevel: BotConfig['detailLevel']): string {
  if (detailLevel === 'short' || tone === 'concise') return '';
  if (tone === 'luxury') {
    return '\n\n*Tip:* I can tailor boutique stays, private transfers, and sunset dining reservations for your dates.';
  }
  if (tone === 'backpacker') {
    return '\n\n*Pro hack:* Team up with travel buddies in the **Contri Split** tab to cut stay & cab costs per head!';
  }
  return '\n\nWant me to save this as a trip plan or create a **Contri** budget group for it? Just click the buttons below!';
}

function extractDays(text: string, fallback: number): number {
  const m = text.match(/(\d+)\s*(?:day|days|night|nights|d)\b/i);
  if (m) return Math.min(14, Math.max(1, parseInt(m[1], 10)));
  if (/\bweekend\b/i.test(text)) return 3;
  if (/\bweek\b/i.test(text)) return 7;
  return fallback;
}

function extractTravelers(text: string): number {
  const m = text.match(/(\d+)\s*(?:friend|friends|people|pax|traveler|travelers|person|persons|member|members)\b/i);
  if (m) return Math.min(20, Math.max(1, parseInt(m[1], 10)));
  if (/\b(couple|honeymoon|two|romantic)\b/i.test(text)) return 2;
  if (/\bsolo\b/i.test(text)) return 1;
  return 2;
}

function extractBudget(text: string): number | null {
  const m = text.match(/(?:₹|rs\.?|inr|\$)\s*([\d,]+)/i);
  if (m) {
    const num = parseInt(m[1].replace(/,/g, ''), 10);
    if (!Number.isNaN(num) && num >= 500) return num;
  }
  const under = text.match(/(?:under|within|budget\s*(?:of|is)?)\s*([\d,]+)\s*(k)?/i);
  if (under) {
    let num = parseInt(under[1].replace(/,/g, ''), 10);
    if (under[2]) num *= 1000;
    if (!Number.isNaN(num) && num >= 500) return num;
  }
  return null;
}

export async function generateBotReply(params: {
  query: string;
  destinations: Destination[];
  botConfig: BotConfig;
  knowledgeBase: KnowledgeBaseEntry[];
  source: 'user' | 'admin-sandbox';
}): Promise<AiReplyResult> {
  const { query, destinations, botConfig, knowledgeBase, source } = params;
  const q = query.trim();
  const lower = q.toLowerCase();
  const now = new Date().toISOString();

  // Check maintenance mode (only blocks user view, admin sandbox still tests)
  if (botConfig.maintenanceMode && source === 'user') {
    return {
      message: {
        id: uid('msg'),
        role: 'assistant',
        content: `🛠️ **${botConfig.name}** is briefly under maintenance while our team updates fresh destination guides. Please explore destinations or use **Contri Split** in the meantime!`,
        timestamp: now,
        source,
        suggestions: ['Browse Destinations', 'Open Contri Split'],
      },
    };
  }

  // Check blocked keywords configured in Admin Bot Studio
  const blocked = botConfig.blockedKeywords.find(
    (kw) => kw.trim().length > 0 && lower.includes(kw.trim().toLowerCase())
  );
  if (blocked) {
    return {
      message: {
        id: uid('msg'),
        role: 'assistant',
        content: `I can't assist with requests involving restricted terms (\`${blocked}\`). I'd be happy to help you plan safe, legal, and memorable itineraries, local food routes, or group Contri splits instead!`,
        timestamp: now,
        source,
        flagged: true,
        matchedRule: `Blocked keyword: ${blocked}`,
        suggestions: ['Suggest safe solo destinations', 'Plan a weekend getaway'],
      },
    };
  }

  // Optional external Gemini-compatible LLM call when Admin enables it with a key
  if (botConfig.enableExternalApi && botConfig.externalApiKey.trim()) {
    try {
      const destList = destinations.map((d) => `${d.name} (${d.region}, ₹${d.avgCostPerDay}/day)`).join('; ');
      const kbContext = knowledgeBase
        .filter((k) => k.active)
        .map((k) => `Q: ${k.question}\nA: ${k.answer}`)
        .join('\n\n');
      const systemCtx = `You are ${botConfig.name}, a travel guide assistant inside Yatra Saathi. Tone: ${botConfig.tone}. Detail: ${botConfig.detailLevel}. Instructions: ${botConfig.systemPrompt}. Catalog: ${destList}. Knowledge Base:\n${kbContext}`;
      const res = await fetch(`${botConfig.externalApiEndpoint}?key=${encodeURIComponent(botConfig.externalApiKey.trim())}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ role: 'user', parts: [{ text: `${systemCtx}\n\nTraveler question: ${q}` }] }],
        }),
      });
      if (res.ok) {
        const data = await res.json();
        const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (text) {
          return {
            message: {
              id: uid('msg'),
              role: 'assistant',
              content: text,
              timestamp: now,
              source,
              suggestions: ['Plan a 4 day Goa trip', 'Show budget breakdown', 'Start a Contri group'],
            },
          };
        }
      }
    } catch {
      // Gracefully fall back to built-in smart engine
    }
  }

  // Small realistic thinking delay handled by caller; match Admin Knowledge Base first
  const activeKb = knowledgeBase.filter((k) => k.active);
  const matchedKb = activeKb.find((entry) =>
    entry.keywords.some((kw) => kw.trim().length > 0 && lower.includes(kw.trim().toLowerCase()))
  );

  const advisory =
    botConfig.advisoryBanner.trim().length > 0
      ? `\n\n> **Travel Advisory:** ${botConfig.advisoryBanner.trim()}`
      : '';

  if (matchedKb && !destinations.some((d) => lower.includes(d.name.toLowerCase()) || lower.includes(d.id.toLowerCase()))) {
    return {
      matchedKbId: matchedKb.id,
      matchedKbQuestion: matchedKb.question,
      message: {
        id: uid('msg'),
        role: 'assistant',
        content: `${tonePrefix(botConfig.tone)}${matchedKb.answer}${advisory}${toneSignoff(botConfig.tone, botConfig.detailLevel)}`,
        timestamp: now,
        source,
        matchedRule: `KB: ${matchedKb.question}`,
        suggestions: [
          'Plan a 4 day Goa trip for 4 friends',
          'Best budget destination under ₹10,000',
          'Packing tips for mountains',
        ],
      },
    };
  }

  // Detect mentioned destinations
  const mentioned = destinations.filter((d) => {
    const tokens = [d.name.toLowerCase(), d.id.toLowerCase(), ...d.name.toLowerCase().split(/[&\s]+/).filter((t) => t.length > 3)];
    return tokens.some((t) => lower.includes(t));
  });

  const money = (inr: number) => formatMoney(inr, botConfig.currency, botConfig.usdRate);

  // Comparison intent: 2+ destinations
  if (mentioned.length >= 2) {
    const [a, b] = mentioned;
    const content = [
      `${tonePrefix(botConfig.tone)}Here's a quick side-by-side comparison of **${a.name}** vs **${b.name}**:`,
      '',
      `**${a.name}** (${a.region} · ${a.category})`,
      `• Avg cost: **${money(a.avgCostPerDay)}/day** · Ideal: **${a.idealDays} days** · Best: **${a.bestMonths}**`,
      `• Vibe: ${a.tagline}`,
      `• Hidden gem: ${a.hiddenGem}`,
      '',
      `**${b.name}** (${b.region} · ${b.category})`,
      `• Avg cost: **${money(b.avgCostPerDay)}/day** · Ideal: **${b.idealDays} days** · Best: **${b.bestMonths}**`,
      `• Vibe: ${b.tagline}`,
      `• Hidden gem: ${b.hiddenGem}`,
      '',
      `**My pick:** Choose **${a.name}** if you want ${a.tags.slice(0, 2).join(' & ').toLowerCase()}, or **${b.name}** for ${b.tags.slice(0, 2).join(' & ').toLowerCase()}.${advisory}${toneSignoff(botConfig.tone, botConfig.detailLevel)}`,
    ].join('\n');

    return {
      detectedDestination: `${a.name} vs ${b.name}`,
      message: {
        id: uid('msg'),
        role: 'assistant',
        content,
        timestamp: now,
        source,
        cards: [
          { type: 'destination', destinationId: a.id },
          { type: 'destination', destinationId: b.id },
        ],
        suggestions: [`Plan a ${a.idealDays} day ${a.name} trip`, `Plan a ${b.idealDays} day ${b.name} trip`, `Food guide for ${a.name}`],
      },
    };
  }

  // Single destination deep recommendation
  if (mentioned.length === 1) {
    const d = mentioned[0];
    const days = extractDays(lower, d.idealDays);
    const travelers = extractTravelers(lower);
    const askedBudget = extractBudget(lower);

    if (/pack|carry|clothes|wear|luggage/i.test(lower)) {
      const gear =
        d.category === 'Mountains' || d.category === 'Adventure'
          ? ['Layered thermal innerwear + windproof jacket', 'Sturdy trekking/grip shoes', 'UV sunglasses, lip balm & SPF 50 sunscreen', 'Reusable insulated water bottle & basic first-aid/AMS meds', 'Power bank (batteries drain faster in cold)']
          : d.category === 'Beach'
            ? ['Breathable linen/cotton outfits & swimwear', 'SPF 50 sunscreen, aloe gel & flip-flops', 'Microfiber towel & waterproof phone pouch', 'Sunglasses, sun hat & light denim jacket for breezy evenings', 'Valid driving licence (for scooter rentals!)']
            : ['Light breathable daywear + modest shawl/scarf for temples & forts', 'Comfortable broken-in walking shoes', 'Portable fan/cap, sunglasses & electrolyte sachets', 'Cross-body sling bag with zipped pocket', 'Reusable water bottle & power bank'];

      return {
        detectedDestination: d.name,
        message: {
          id: uid('msg'),
          role: 'assistant',
          content: `${tonePrefix(botConfig.tone)}Here's your smart packing checklist for **${d.name}** (${d.bestMonths}):\n\n${gear.map((g) => `• ${g}`).join('\n')}\n\n**Safety note:** ${d.safetyTip}${advisory}`,
          timestamp: now,
          source,
          cards: [{ type: 'destination', destinationId: d.id }],
          suggestions: [`Plan a ${days} day ${d.name} trip`, `Best food in ${d.name}`, `Hidden gems in ${d.name}`],
        },
      };
    }

    if (/food|eat|dish|restaurant|cafe|street food|thali/i.test(lower)) {
      return {
        detectedDestination: d.name,
        message: {
          id: uid('msg'),
          role: 'assistant',
          content: `${tonePrefix(botConfig.tone)}Must-try food trail in **${d.name}** (${d.region}):\n\n${d.foodMustTry.map((f, i) => `${i + 1}. **${f}**`).join('\n')}\n\nAverage daily food budget: **${money(d.budgetBreakdown.food)}/person/day**.${advisory}${toneSignoff(botConfig.tone, botConfig.detailLevel)}`,
          timestamp: now,
          source,
          cards: [{ type: 'destination', destinationId: d.id }],
          suggestions: [`Plan a ${d.idealDays} day ${d.name} trip`, `Hidden gem in ${d.name}`, `Budget for ${d.name}`],
        },
      };
    }

    if (/hidden|secret|offbeat|quiet|less crowded/i.test(lower)) {
      return {
        detectedDestination: d.name,
        message: {
          id: uid('msg'),
          role: 'assistant',
          content: `${tonePrefix(botConfig.tone)}**Hidden Gem in ${d.name}:**\n\n${d.hiddenGem}\n\n**Getting there tip:** ${d.gettingThere}${advisory}`,
          timestamp: now,
          source,
          cards: [{ type: 'destination', destinationId: d.id }],
          suggestions: [`Best food in ${d.name}`, `Safety tips for ${d.name}`, `Start ${d.name} Contri group`],
        },
      };
    }

    if (/safe|safety|danger|scam|tip|reach|flight|train|airport|when|best time|weather/i.test(lower)) {
      return {
        detectedDestination: d.name,
        message: {
          id: uid('msg'),
          role: 'assistant',
          content: `${tonePrefix(botConfig.tone)}Essential guide for **${d.name}**:\n\n• **Best time to visit:** ${d.bestMonths}\n• **How to reach:** ${d.gettingThere}\n• **Safety tip:** ${d.safetyTip}\n• **Local favorite:** ${d.hiddenGem}${advisory}`,
          timestamp: now,
          source,
          cards: [{ type: 'destination', destinationId: d.id }],
          suggestions: [`Plan a ${d.idealDays} day ${d.name} trip`, `Packing list for ${d.name}`, `Food guide for ${d.name}`],
        },
      };
    }

    // Default rich itinerary + budget card
    const dailyTotal =
      botConfig.tone === 'luxury'
        ? Math.round(d.avgCostPerDay * 1.65)
        : botConfig.tone === 'backpacker'
          ? Math.round(d.avgCostPerDay * 0.72)
          : d.avgCostPerDay;

    const estPerPerson = dailyTotal * days;
    const estGroup = estPerPerson * travelers;
    const factor = botConfig.tone === 'luxury' ? 1.65 : botConfig.tone === 'backpacker' ? 0.72 : 1;

    const budgetNote = askedBudget
      ? askedBudget >= estPerPerson
        ? `Great news — your budget of **${money(askedBudget)}** comfortably fits a ${days}-day ${d.name} plan (estimated **${money(estPerPerson)}/person**)!`
        : `Your target of **${money(askedBudget)}** is tight for ${days} days (typical **${money(estPerPerson)}/person**). Try hostels/homestays, public buses, and sharing cabs via **Contri** to bring it closer to your goal.`
      : `Estimated budget for **${travelers} traveler${travelers > 1 ? 's' : ''} · ${days} days**: **${money(estGroup)} total** (**${money(estPerPerson)}/person**).`;

    const cards: ChatCardAction[] = [
      {
        type: 'itinerary',
        destinationId: d.id,
        title: `${d.name} ${days}-Day Plan`,
        days,
        travelers,
        estimatedTotal: estGroup,
        itineraryItems: d.sampleItinerary,
      },
      {
        type: 'budget',
        destinationId: d.id,
        title: `${d.name} Trip Contri`,
        days,
        travelers,
        estimatedTotal: estGroup,
        budgetSplit: {
          stay: Math.round(d.budgetBreakdown.stay * factor * days * travelers),
          food: Math.round(d.budgetBreakdown.food * factor * days * travelers),
          transport: Math.round(d.budgetBreakdown.transport * factor * days * travelers),
          activities: Math.round(d.budgetBreakdown.activities * factor * days * travelers),
        },
      },
    ];

    const summaryLines =
      botConfig.detailLevel === 'short'
        ? [
            `${tonePrefix(botConfig.tone)}**${d.name}** (${d.bestMonths}) — ${d.tagline}.`,
            budgetNote,
            `Top spots: ${d.highlights.slice(0, 3).join(' · ')}.`,
          ]
        : [
            `${tonePrefix(botConfig.tone)}Here's a tailored **${days}-day ${d.name} guide** for **${travelers} traveler${travelers > 1 ? 's' : ''}**!`,
            '',
            budgetNote,
            '',
            `**Top Highlights:**`,
            ...d.highlights.slice(0, 4).map((h) => `• ${h}`),
            '',
            `**Must-try Food:** ${d.foodMustTry.slice(0, 3).join(', ')}`,
            `**Hidden Gem:** ${d.hiddenGem}`,
            `**Best Months:** ${d.bestMonths} · **Safety:** ${d.safetyTip}`,
          ];

    return {
      detectedDestination: d.name,
      message: {
        id: uid('msg'),
        role: 'assistant',
        content: `${summaryLines.join('\n')}${advisory}${toneSignoff(botConfig.tone, botConfig.detailLevel)}`,
        timestamp: now,
        source,
        cards,
        suggestions: [
          `Best food in ${d.name}`,
          `Packing list for ${d.name}`,
          `Hidden gem in ${d.name}`,
          `Compare ${d.name} vs ${destinations.find((x) => x.id !== d.id)?.name || 'Jaipur'}`,
        ],
      },
    };
  }

  // Budget / general recommendation intent
  const budgetAmt = extractBudget(lower);
  if (/budget|cheap|under|recommend|suggest|where should|best place|trip idea|weekend|honeymoon|couple|friends|family|solo|beach|mountain|snow|spiritual/i.test(lower)) {
    let matches = [...destinations];
    if (/beach|sea|coast|party/i.test(lower)) matches = matches.filter((d) => d.category === 'Beach');
    else if (/mountain|snow|hill|trek|cold/i.test(lower)) matches = matches.filter((d) => d.category === 'Mountains' || d.category === 'Adventure');
    else if (/heritage|fort|palace|history|royal/i.test(lower)) matches = matches.filter((d) => d.category === 'Heritage');
    else if (/spiritual|temple|peace|soul/i.test(lower)) matches = matches.filter((d) => d.category === 'Spiritual');
    else if (/couple|honeymoon|romantic/i.test(lower)) matches = matches.filter((d) => d.tags.some((t) => /couple|lake|nature/i.test(t)));
    else if (/budget|cheap/i.test(lower) || budgetAmt) matches = matches.sort((a, b) => a.avgCostPerDay - b.avgCostPerDay);

    if (matches.length === 0) matches = [...destinations];
    const top = matches.slice(0, 3);

    return {
      detectedDestination: top[0]?.name,
      message: {
        id: uid('msg'),
        role: 'assistant',
        content: [
          `${tonePrefix(botConfig.tone)}Based on what you're looking for${budgetAmt ? ` (budget ~**${money(budgetAmt)}**)` : ''}, here are my top **${top.length} picks**:`,
          '',
          ...top.map((d) => `• **${d.name}** (${d.category} · ${money(d.avgCostPerDay)}/day · ${d.bestMonths}) — ${d.tagline}`),
          advisory,
          toneSignoff(botConfig.tone, botConfig.detailLevel),
        ]
          .filter(Boolean)
          .join('\n'),
        timestamp: now,
        source,
        cards: top.map((d) => ({ type: 'destination' as const, destinationId: d.id })),
        suggestions: top.map((d) => `Plan a ${d.idealDays} day ${d.name} trip`),
      },
    };
  }

  // Greeting / fallback
  if (/^(hi|hello|hey|namaste|yo|good morning|good evening)/i.test(lower)) {
    return {
      message: {
        id: uid('msg'),
        role: 'assistant',
        content: botConfig.greeting + advisory,
        timestamp: now,
        source,
        suggestions: [
          'Plan a 4 day Goa trip for 4 friends',
          'Best budget destination under ₹10,000',
          'How does the Contri system work?',
          'Compare Jaipur vs Udaipur',
        ],
      },
    };
  }

  // Smart helpful fallback with catalog pointers
  const randomTwo = destinations.slice(0, 2);
  return {
    message: {
      id: uid('msg'),
      role: 'assistant',
      content: [
        `${tonePrefix(botConfig.tone)}I'd love to help with **"${q}"**! Here are the best ways I can assist right now:`,
        '',
        '• Ask for an itinerary: *"Plan a 4 day Goa trip for 4 friends"*',
        '• Ask about food, packing, or safety: *"Packing list for Manali"*',
        '• Compare two destinations: *"Compare Jaipur vs Udaipur"*',
        '• Learn about group bill splitting: *"How does Contri work?"*',
        '',
        `Trending right now: **${destinations.map((d) => d.name).slice(0, 5).join(', ')}**.${advisory}`,
      ].join('\n'),
      timestamp: now,
      source,
      cards: randomTwo.map((d) => ({ type: 'destination', destinationId: d.id })),
      suggestions: [
        'Plan a 4 day Goa trip for 4 friends',
        'Budget itinerary for Varanasi',
        'How does the Contri system work?',
      ],
    },
  };
}
