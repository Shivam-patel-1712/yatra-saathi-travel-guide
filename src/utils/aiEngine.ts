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

function pick<T>(items: T[], seed?: number): T {
  const idx = seed !== undefined ? Math.abs(seed) % items.length : Math.floor(Math.random() * items.length);
  return items[idx];
}

function openerFor(tone: BotConfig['tone'], variant?: number): string {
  switch (tone) {
    case 'luxury':
      return pick(
        [
          'Here is a thoughtfully curated recommendation for a refined escape — ',
          'Crafted with comfort and unforgettable views in mind — ',
          'Allow me to sketch an effortless, elevated experience: ',
        ],
        variant
      );
    case 'backpacker':
      return pick(
        [
          'Love a smart, value-packed plan! Here is the real insider scoop — ',
          'Keeping it light on the wallet and big on memories: ',
          'Here is your street-smart budget game plan — ',
        ],
        variant
      );
    case 'concise':
      return '';
    case 'friendly':
    default:
      return pick(
        [
          'Oh, brilliant choice! ',
          'Sounds like an unforgettable getaway in the making! ',
          'Love where your mind is going — here is how I would do it: ',
          'Let’s turn that idea into a proper plan! ',
        ],
        variant
      );
  }
}

function closingFor(tone: BotConfig['tone'], detailLevel: BotConfig['detailLevel'], variant?: number): string {
  if (detailLevel === 'short' || tone === 'concise') return '';
  if (tone === 'luxury') {
    return `\n\n*Concierge note:* ${pick(
      [
        'Ask me for boutique sunset stays, private transfer tips, or fine-dining reservations next.',
        'I can also shape a slower, wellness-first pace tailored to your exact dates.',
      ],
      variant
    )}`;
  }
  if (tone === 'backpacker') {
    return `\n\n*Saver tip:* ${pick(
      [
        'Hop into **Contri Split** with your crew to cut villa & cab costs right down the middle!',
        'Ask me for hostel hacks, cheap local eats, or student pass tricks anytime.',
      ],
      variant
    )}`;
  }
  return `\n\n${pick(
    [
      'Want me to tweak the pace, add food stops, or drop this straight into your **Trip Planner**?',
      'Tap a card below to save the itinerary or kick off a **Contri** group — or ask me a follow-up like *"what should I pack?"*!',
      'Curious about hidden gems, local etiquette, or sunrise photo spots? Just ask!',
    ],
    variant
  )}`;
}

function extractDays(text: string, fallback: number): number {
  const m = text.match(/(\d+)\s*(?:day|days|din|night|nights|d)\b/i);
  if (m) return Math.min(14, Math.max(1, parseInt(m[1], 10)));
  if (/\b(long weekend)\b/i.test(text)) return 4;
  if (/\b(weekend|wknd|2-3)\b/i.test(text)) return 3;
  if (/\b(week|hafta)\b/i.test(text)) return 7;
  return fallback;
}

function extractTravelers(text: string): number {
  const m = text.match(/(\d+)\s*(?:friend|friends|dost|doston|log|people|pax|traveler|travelers|person|persons|member|members)\b/i);
  if (m) return Math.min(20, Math.max(1, parseInt(m[1], 10)));
  if (/\b(couple|honeymoon|partner|wife|husband|gf|bf|romantic|two)\b/i.test(text)) return 2;
  if (/\b(family|parents|kids|children|mummy|papa)\b/i.test(text)) return 4;
  if (/\b(solo|alone|akele|myself)\b/i.test(text)) return 1;
  if (/\b(squad|group|gang|friends|doston)\b/i.test(text)) return 4;
  return 2;
}

function extractBudget(text: string): number | null {
  const m = text.match(/(?:₹|rs\.?|inr|\$)\s*([\d,]+)/i);
  if (m) {
    const num = parseInt(m[1].replace(/,/g, ''), 10);
    if (!Number.isNaN(num) && num >= 500) return num;
  }
  const under = text.match(/(?:under|within|budget\s*(?:of|is)?|paise|around)\s*([\d,]+)\s*(k)?/i);
  if (under) {
    let num = parseInt(under[1].replace(/,/g, ''), 10);
    if (under[2]) num *= 1000;
    if (!Number.isNaN(num) && num >= 500) return num;
  }
  return null;
}

function findDestinationsInText(text: string, destinations: Destination[]): Destination[] {
  const lower = text.toLowerCase();
  return destinations.filter((d) => {
    const nameTokens = d.name
      .toLowerCase()
      .split(/[&\s]+/)
      .filter((t) => t.length > 3);
    const aliases: string[] = [];
    if (d.id === 'kerala') aliases.push('kerala', 'alleppey', 'munnar', 'backwater');
    if (d.id === 'ladakh') aliases.push('leh', 'ladakh', 'pangong', 'nubra');
    if (d.id === 'varanasi') aliases.push('varanasi', 'banaras', 'kashi', 'ghat');
    if (d.id === 'goa') aliases.push('goa', 'anjuna', 'palolem', 'baga', 'panjim');
    if (d.id === 'jaipur') aliases.push('jaipur', 'pink city', 'amber fort', 'hawa mahal');
    if (d.id === 'manali') aliases.push('manali', 'solang', 'sissu', 'atal tunnel', 'himachal');
    if (d.id === 'udaipur') aliases.push('udaipur', 'pichola', 'city of lakes');
    const tokens = new Set([d.name.toLowerCase(), d.id.toLowerCase(), ...nameTokens, ...aliases]);
    return [...tokens].some((t) => t && lower.includes(t));
  });
}

function inferContextDestination(
  recentHistory: ChatMessage[] | undefined,
  destinations: Destination[]
): Destination | undefined {
  if (!recentHistory || recentHistory.length === 0) return undefined;
  const reversed = [...recentHistory].reverse();
  for (const m of reversed) {
    if (m.cards && m.cards.length > 0) {
      const cardWithDest = m.cards.find((c) => c.destinationId);
      if (cardWithDest?.destinationId) {
        const found = destinations.find((d) => d.id === cardWithDest.destinationId);
        if (found) return found;
      }
    }
    const hits = findDestinationsInText(m.content, destinations);
    if (hits.length === 1) return hits[0];
  }
  return undefined;
}

export async function generateBotReply(params: {
  query: string;
  destinations: Destination[];
  botConfig: BotConfig;
  knowledgeBase: KnowledgeBaseEntry[];
  source: 'user' | 'admin-sandbox';
  recentHistory?: ChatMessage[];
  variant?: number;
}): Promise<AiReplyResult> {
  const { query, destinations, botConfig, knowledgeBase, source, recentHistory, variant } = params;
  const q = query.trim();
  const lower = q.toLowerCase();
  const now = new Date().toISOString();

  // Maintenance mode check (only affects regular users; Admin Sandbox stays live)
  if (botConfig.maintenanceMode && source === 'user') {
    return {
      message: {
        id: uid('msg'),
        role: 'assistant',
        content: `🛠️ **${botConfig.name}** is taking a quick coffee break while we refresh local guides and seasonal tips. Meanwhile, feel free to browse **Explore**, tweak your **Trip Planner**, or settle up in **Contri Split**!`,
        timestamp: now,
        source,
        suggestions: ['Browse Destinations', 'Open Contri Split'],
      },
    };
  }

  // Safety / blocked keyword check configured in Admin Bot Studio
  const blocked = botConfig.blockedKeywords.find(
    (kw) => kw.trim().length > 0 && lower.includes(kw.trim().toLowerCase())
  );
  if (blocked) {
    return {
      message: {
        id: uid('msg'),
        role: 'assistant',
        content: `I want to keep your travels safe and stress-free, so I can't help with requests involving \`${blocked}\`. Ask me instead for safe solo itineraries, budget hacks, scenic road trips, or local food trails!`,
        timestamp: now,
        source,
        flagged: true,
        matchedRule: `Blocked keyword: ${blocked}`,
        suggestions: ['Safe solo destinations in India', 'Weekend trip ideas', 'How does Contri work?'],
      },
    };
  }

  // Optional external live Gemini API when enabled in Admin
  if (botConfig.enableExternalApi && botConfig.externalApiKey.trim()) {
    try {
      const destList = destinations.map((d) => `${d.name} (${d.region}, ₹${d.avgCostPerDay}/day)`).join('; ');
      const kbContext = knowledgeBase
        .filter((k) => k.active)
        .map((k) => `Q: ${k.question}\nA: ${k.answer}`)
        .join('\n\n');
      const systemCtx = `You are ${botConfig.name}, a warm, articulate, well-traveled guide inside Yatra Saathi. Tone: ${botConfig.tone}. Detail: ${botConfig.detailLevel}. Instructions: ${botConfig.systemPrompt}. Catalog: ${destList}. Knowledge Base:\n${kbContext}`;
      const res = await fetch(
        `${botConfig.externalApiEndpoint}?key=${encodeURIComponent(botConfig.externalApiKey.trim())}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ role: 'user', parts: [{ text: `${systemCtx}\n\nTraveler question: ${q}` }] }],
          }),
        }
      );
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
              suggestions: ['Show budget breakdown', 'What should I pack?', 'Best local food spots'],
            },
          };
        }
      }
    } catch {
      // gracefully fall back to built-in engine
    }
  }

  const advisory =
    botConfig.advisoryBanner.trim().length > 0
      ? `\n\n> **Live Travel Advisory:** ${botConfig.advisoryBanner.trim()}`
      : '';

  const money = (inr: number) => formatMoney(inr, botConfig.currency, botConfig.usdRate);
  const directMentioned = findDestinationsInText(lower, destinations);

  // Match Admin-managed Knowledge Base first when no specific destination overrides it
  const activeKb = knowledgeBase.filter((k) => k.active);
  const matchedKb = activeKb.find((entry) =>
    entry.keywords.some((kw) => kw.trim().length > 0 && lower.includes(kw.trim().toLowerCase()))
  );

  if (matchedKb && directMentioned.length === 0) {
    return {
      matchedKbId: matchedKb.id,
      matchedKbQuestion: matchedKb.question,
      message: {
        id: uid('msg'),
        role: 'assistant',
        content: `${openerFor(botConfig.tone, variant)}${matchedKb.answer}${advisory}${closingFor(botConfig.tone, botConfig.detailLevel, variant)}`,
        timestamp: now,
        source,
        matchedRule: `KB: ${matchedKb.question}`,
        suggestions: [
          'Plan a 4 day Goa trip for 4 friends',
          'Best budget destination under ₹10,000',
          'Packing list for mountains',
        ],
      },
    };
  }

  // Follow-up conversation memory!
  const isFollowUpCue = /\b(there|it|this place|same place|that trip|pack|food|eat|safe|safety|reach|weather|best time|photo|sunrise|sunset|etiquette|culture|veg|budget|cost|more days|extend|\d+\s*days?)\b/i.test(lower);
  const mentioned =
    directMentioned.length > 0
      ? directMentioned
      : isFollowUpCue
        ? (() => {
            const ctx = inferContextDestination(recentHistory, destinations);
            return ctx ? [ctx] : [];
          })()
        : [];

  // Thanks / casual conversational warmth
  if (/^(thanks|thank you|thx|shukriya|dhanyawad|awesome|great|nice|cool|super|mast)\b/i.test(lower)) {
    return {
      message: {
        id: uid('msg'),
        role: 'assistant',
        content: pick(
          [
            "You're so welcome! Whenever you're ready, tell me your next stop or open **Contri Split** to keep group bills super smooth. Safe and joyful travels!",
            'Anytime, happy traveler! Let me know if you want to tweak your itinerary, uncover a quiet cafe, or calculate your per-person budget.',
            'Glad that helped! Remember: early mornings beat the crowds, good shoes save the day, and splitting cabs in **Contri** saves your wallet.',
          ],
          variant
        ),
        timestamp: now,
        source,
        suggestions: ['Compare two destinations', 'Suggest a hidden gem', 'Weekend escape ideas'],
      },
    };
  }

  // Side-by-side comparison of 2+ destinations
  if (mentioned.length >= 2) {
    const [a, b] = mentioned;
    const content = [
      `${openerFor(botConfig.tone, variant)}Let's put **${a.name}** and **${b.name}** side by side so you can pick your exact vibe:`,
      '',
      `**${a.name}** — *${a.region} · ${a.category}*`,
      `• Budget rhythm: **${money(a.avgCostPerDay)}/day** · Sweet spot: **${a.idealDays} days** · Peak season: **${a.bestMonths}**`,
      `• Atmosphere: ${a.tagline}`,
      `• Secret corner: ${a.hiddenGem}`,
      '',
      `**${b.name}** — *${b.region} · ${b.category}*`,
      `• Budget rhythm: **${money(b.avgCostPerDay)}/day** · Sweet spot: **${b.idealDays} days** · Peak season: **${b.bestMonths}**`,
      `• Atmosphere: ${b.tagline}`,
      `• Secret corner: ${b.hiddenGem}`,
      '',
      `**My honest verdict:** Pick **${a.name}** if you're craving ${a.tags.slice(0, 2).join(' and ').toLowerCase()}, or go with **${b.name}** for ${b.tags.slice(0, 2).join(' and ').toLowerCase()}.${advisory}${closingFor(botConfig.tone, botConfig.detailLevel, variant)}`,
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
        suggestions: [
          `Plan a ${a.idealDays} day ${a.name} trip`,
          `Plan a ${b.idealDays} day ${b.name} trip`,
          `Best food in ${a.name}`,
        ],
      },
    };
  }

  // Deep single destination replies (works with memory too!)
  if (mentioned.length === 1) {
    const d = mentioned[0];
    const days = extractDays(lower, d.idealDays);
    const travelers = extractTravelers(lower);
    const askedBudget = extractBudget(lower);
    const memoryTag = directMentioned.length === 0 ? `Memory: ${d.name}` : undefined;

    if (/\b(pack|carry|clothes|wear|luggage|kapde|saman|checklist|bag)\b/i.test(lower)) {
      const gear =
        d.category === 'Mountains' || d.category === 'Adventure'
          ? [
              'Breathable thermal layers + a reliable windproof shell jacket',
              'Grip-heavy trekking shoes (broken in before the trip!)',
              'Polarized UV sunglasses, hydrating lip balm & SPF 50 sunscreen',
              'Insulated reusable bottle + basic first-aid & altitude essentials',
              'High-capacity power bank (cold air drains phone batteries quickly)',
            ]
          : d.category === 'Beach'
            ? [
                'Breezy linen or cotton daywear, swimwear & a light evening overshirt',
                'Reef-safe SPF 50 sunscreen, soothing aloe gel & comfortable flip-flops',
                'Quick-dry microfiber towel & waterproof phone pouch for kayaking',
                'Wide-brim sun hat, sunglasses & light sling bag',
                'Physical driving licence + helmet strap if you plan to rent scooters',
              ]
            : [
                'Light, airy outfits plus a versatile scarf/shawl for temples & heritage halls',
                'Well-cushioned walking shoes for fort steps and bustling bazaar lanes',
                'Cap, sunglasses, pocket umbrella & electrolyte sachets for sunny afternoons',
                'Zippered cross-body bag to keep tickets and valuables close',
                'Reusable water bottle & compact power bank for long photo walks',
              ];

      return {
        detectedDestination: d.name,
        message: {
          id: uid('msg'),
          role: 'assistant',
          content: `${openerFor(botConfig.tone, variant)}Packing smart for **${d.name}** (${d.bestMonths}) makes the whole trip lighter and calmer:\n\n${gear.map((g) => `• ${g}`).join('\n')}\n\n**Local heads-up:** ${d.safetyTip}${advisory}`,
          timestamp: now,
          source,
          matchedRule: memoryTag,
          cards: [{ type: 'destination', destinationId: d.id }],
          suggestions: [`Plan a ${days} day ${d.name} trip`, `Must-try food in ${d.name}`, `Hidden gems in ${d.name}`],
        },
      };
    }

    if (/\b(food|eat|dish|restaurant|cafe|street food|thali|khana|veg|vegetarian|breakfast|dinner)\b/i.test(lower)) {
      const vegNote = /\b(veg|vegetarian|jain)\b/i.test(lower)
        ? '\n\n*Veg-friendly reassurance:* Ask for traditional thalis, freshly steamed local breakfasts, and well-reviewed family kitchens — almost every highlight spot in India crafts memorable vegetarian versions!'
        : '';
      return {
        detectedDestination: d.name,
        message: {
          id: uid('msg'),
          role: 'assistant',
          content: `${openerFor(botConfig.tone, variant)}Bring your appetite — **${d.name}** (${d.region}) is a joy to taste! Start with these unmissable flavors:\n\n${d.foodMustTry.map((f, i) => `${i + 1}. **${f}**`).join('\n')}${vegNote}\n\n**Typical food budget:** around **${money(d.budgetBreakdown.food)}/person/day** (mix of beloved street classics and cozy sit-down spots).${advisory}${closingFor(botConfig.tone, botConfig.detailLevel, variant)}`,
          timestamp: now,
          source,
          matchedRule: memoryTag,
          cards: [{ type: 'destination', destinationId: d.id }],
          suggestions: [`What should I pack for ${d.name}?`, `Hidden gem in ${d.name}`, `Plan a ${d.idealDays} day ${d.name} trip`],
        },
      };
    }

    if (/\b(hidden|secret|offbeat|quiet|less crowded|peaceful|photo|sunrise|sunset|instagram)\b/i.test(lower)) {
      return {
        detectedDestination: d.name,
        message: {
          id: uid('msg'),
          role: 'assistant',
          content: `${openerFor(botConfig.tone, variant)}If you love dodging the tourist rush in **${d.name}**, bookmark this beauty:\n\n**Insider Secret:** ${d.hiddenGem}\n\n**Golden-hour tip:** Arrive roughly **35–40 minutes before sunset** (or right at dawn!) for painterly light, gentle breezes, and uncrowded frames.\n\n**Easy access note:** ${d.gettingThere}${advisory}`,
          timestamp: now,
          source,
          matchedRule: memoryTag,
          cards: [{ type: 'destination', destinationId: d.id }],
          suggestions: [`Must-try food in ${d.name}`, `Safety & etiquette in ${d.name}`, `Start ${d.name} Contri group`],
        },
      };
    }

    if (/\b(culture|etiquette|respect|local|language|tip|safe|safety|solo|female|family|reach|flight|train|airport|when|best time|weather|season|thandi|barish)\b/i.test(lower)) {
      const audienceTip = /\b(solo|female|alone)\b/i.test(lower)
        ? '\n• **Solo traveler comfort:** Stay in well-rated central hostels/boutique homestays, share your live route with a friend, and pick daytime intercity transfers.'
        : /\b(family|parents|kids)\b/i.test(lower)
          ? '\n• **Family pacing:** Keep afternoons lighter with shaded lunches or courtyard breaks, and pre-book AC private transfers for smooth hops.'
          : '';
      return {
        detectedDestination: d.name,
        message: {
          id: uid('msg'),
          role: 'assistant',
          content: `${openerFor(botConfig.tone, variant)}Here is your practical insider briefing for **${d.name}**:\n\n• **Ideal weather window:** ${d.bestMonths}\n• **Smoothest way to reach:** ${d.gettingThere}\n• **Safety & smart habits:** ${d.safetyTip}\n• **Local culture etiquette:** Greet warmly, dress modestly around sacred spaces, carry small cash notes for village stalls, and ask politely before photographing locals.${audienceTip}${advisory}`,
          timestamp: now,
          source,
          matchedRule: memoryTag,
          cards: [{ type: 'destination', destinationId: d.id }],
          suggestions: [`Plan a ${d.idealDays} day ${d.name} trip`, `Packing list for ${d.name}`, `Food trail in ${d.name}`],
        },
      };
    }

    // Default rich, warm itinerary + live action cards
    const factor = botConfig.tone === 'luxury' ? 1.65 : botConfig.tone === 'backpacker' ? 0.72 : 1;
    const dailyTotal = Math.round(d.avgCostPerDay * factor);
    const estPerPerson = dailyTotal * days;
    const estGroup = estPerPerson * travelers;

    const budgetNote = askedBudget
      ? askedBudget >= estPerPerson
        ? `Fantastic news — your **${money(askedBudget)}** target fits a comfortable ${days}-day ${d.name} rhythm (estimated **${money(estPerPerson)}/person**), leaving nice breathing room for spontaneous cafe stops!`
        : `Your **${money(askedBudget)}** target is a bit snug for ${days} days (typical spend sits around **${money(estPerPerson)}/person**). Swap private stays for boutique hostels, ride local buses, and share cabs through **Contri Split** to trim costs effortlessly.`
      : `For **${travelers} traveler${travelers > 1 ? 's' : ''} across ${days} days**, expect roughly **${money(estGroup)} total** (**${money(estPerPerson)}/person**).`;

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
            `${openerFor(botConfig.tone, variant)}**${d.name}** (${d.bestMonths}) — ${d.tagline}.`,
            budgetNote,
            `Unmissable highlights: ${d.highlights.slice(0, 3).join(' · ')}.`,
          ]
        : [
            `${openerFor(botConfig.tone, variant)}Here is a vibrant **${days}-day ${d.name} blueprint** crafted for **${travelers} traveler${travelers > 1 ? 's' : ''}**.`,
            '',
            budgetNote,
            '',
            `**Signature Experiences:**`,
            ...d.highlights.slice(0, 4).map((h) => `• ${h}`),
            '',
            `**Must-Taste Flavors:** ${d.foodMustTry.slice(0, 3).join(', ')}`,
            `**Tucked-Away Gem:** ${d.hiddenGem}`,
            `**Best Season:** ${d.bestMonths} · **Good to know:** ${d.safetyTip}`,
          ];

    return {
      detectedDestination: d.name,
      message: {
        id: uid('msg'),
        role: 'assistant',
        content: `${summaryLines.join('\n')}${advisory}${closingFor(botConfig.tone, botConfig.detailLevel, variant)}`,
        timestamp: now,
        source,
        matchedRule: memoryTag,
        cards,
        suggestions: [
          `Best food in ${d.name}`,
          `What should I pack for ${d.name}?`,
          `Sunrise & hidden gem in ${d.name}`,
          `Compare ${d.name} vs ${destinations.find((x) => x.id !== d.id)?.name || 'Jaipur'}`,
        ],
      },
    };
  }

  // Broad discovery / mood / Hinglish recommendation intent
  const budgetAmt = extractBudget(lower);
  if (
    /\b(budget|cheap|sasta|under|recommend|suggest|where|kahan|ghumne|best place|trip idea|weekend|honeymoon|couple|romantic|friends|doston|family|solo|beach|mountain|snow|thanda|spiritual|peace|road trip|adventure|nature)\b/i.test(
      lower
    )
  ) {
    let matches = [...destinations];
    if (/\b(beach|sea|coast|party|island)\b/i.test(lower)) {
      matches = matches.filter((d) => d.category === 'Beach');
    } else if (/\b(mountain|snow|hill|trek|cold|thanda)\b/i.test(lower)) {
      matches = matches.filter((d) => d.category === 'Mountains' || d.category === 'Adventure');
    } else if (/\b(heritage|fort|palace|history|royal|culture)\b/i.test(lower)) {
      matches = matches.filter((d) => d.category === 'Heritage');
    } else if (/\b(spiritual|temple|peace|soul|ghat)\b/i.test(lower)) {
      matches = matches.filter((d) => d.category === 'Spiritual');
    } else if (/\b(couple|honeymoon|romantic)\b/i.test(lower)) {
      matches = matches.filter((d) => d.tags.some((t) => /couple|lake|nature/i.test(t)));
    } else if (/\b(budget|cheap|sasta)\b/i.test(lower) || budgetAmt) {
      matches = matches.sort((a, b) => a.avgCostPerDay - b.avgCostPerDay);
    } else if (/\b(weekend)\b/i.test(lower)) {
      matches = matches.filter((d) => d.idealDays <= 4);
    }

    if (matches.length === 0) matches = [...destinations];
    const top = matches.slice(0, 3);

    return {
      detectedDestination: top[0]?.name,
      message: {
        id: uid('msg'),
        role: 'assistant',
        content: [
          `${openerFor(botConfig.tone, variant)}Here are **${top.length} standout matches**${budgetAmt ? ` tuned around a **${money(budgetAmt)}** budget` : ''} — each brings its own unforgettable rhythm:`,
          '',
          ...top.map(
            (d) =>
              `• **${d.name}** (*${d.category} · ${money(d.avgCostPerDay)}/day · ${d.bestMonths}*) — ${d.tagline}`
          ),
          advisory,
          closingFor(botConfig.tone, botConfig.detailLevel, variant),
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

  // Greeting
  if (/^(hi|hello|hey|namaste|yo|hii|hola|good morning|good evening|kya haal)\b/i.test(lower)) {
    return {
      message: {
        id: uid('msg'),
        role: 'assistant',
        content: botConfig.greeting + advisory,
        timestamp: now,
        source,
        suggestions: [
          'Plan a 4 day Goa trip for 4 friends',
          'Suggest a romantic weekend getaway',
          'Compare Jaipur vs Udaipur',
          'Best budget trip under ₹10,000',
        ],
      },
    };
  }

  // Helpful, conversational fallback
  const picks = destinations.slice(0, 2);
  return {
    message: {
      id: uid('msg'),
      role: 'assistant',
      content: [
        `${openerFor(botConfig.tone, variant)}I caught your curiosity about **"${q}"** — let's narrow it down so I can give you genuinely golden advice!`,
        '',
        '• **Build a trip:** *"Plan a 4 day Goa trip for 4 friends"*',
        '• **Compare vibes:** *"Compare Manali vs Ladakh"*',
        '• **Go local:** *"Must-try veg food in Jaipur"* or *"Hidden sunrise spot in Udaipur"*',
        '• **Prep smart:** *"Packing list for Kerala backwaters"*',
        '',
        `Popular right now: **${destinations.map((d) => d.name).slice(0, 6).join(', ')}**. Try tapping one of the quick-reply chips below or use the **Trip Builder** bar!${advisory}`,
      ].join('\n'),
      timestamp: now,
      source,
      cards: picks.map((d) => ({ type: 'destination', destinationId: d.id })),
      suggestions: [
        'Plan a 4 day Goa trip for 4 friends',
        'Budget itinerary for Varanasi',
        'How does the Contri system work?',
      ],
    },
  };
}
