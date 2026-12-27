# Yatra Saathi — AI Travel Guide & Group Contri Companion

An interactive, modern travel guide web app featuring **Saathi AI** (an AI-assisted travel chatbot), a curated destination explorer, a day-by-day trip planner, a full **Contri** group expense splitter & settlement calculator, community traveler tips, an **Admin Control Panel** with live Bot Studio, and one-click shareable links with QR codes.

---

## Features

### 1. AI-Assisted Travel Chatbot (`Saathi AI`)
- Multi-thread chat history with typing animations, reply copying, and 👍/👎 feedback linked directly to Admin Analytics.
- Built-in smart travel AI engine (**works offline with zero API key required**):
  - Generates tailored day-by-day itineraries & budgets based on destination, duration, group size, and tone.
  - Compares destinations side by side (e.g., *Manali vs Ladakh*).
  - Answers questions about local food trails, packing lists, hidden gems, best travel months, transport, and safety tips.
  - Prioritizes custom Knowledge Base (FAQ) rules and safety filters configured live in the Admin Panel.
- Rich **interactive action cards** inside chat: Destination cards, Itinerary cards (**Save to Planner**), and Group Budget cards (**Start Contri Group**).
- Optional **Live Gemini API** toggle inside **Admin → Access & Share** (stored locally in the browser).

### 2. Curated Explore View & Trip Planner
- Editorial hero search bar with category filters (`Beach`, `Mountains`, `Heritage`, `Backwaters`, `Adventure`, `Spiritual`, `Saved`) and daily budget slider.
- 7 pre-seeded destinations (**Goa**, **Jaipur**, **Manali**, **Alleppey & Munnar**, **Leh & Ladakh**, **Varanasi**, **Udaipur**) with daily budget breakdowns, highlights, must-try food, hidden gems, safety tips, and 3-day sample itineraries.
- Interactive **Trip Planner** to add/remove day-by-day activities, monitor planned costs vs target budget, link to Contri groups, and share itineraries.

### 3. Contri System (Expense Splitter + Community Tips)
- **Group Expense Contri Engine**:
  - Manage multiple trip groups and travelers with optional UPI IDs.
  - Split expenses by **Equal**, **Exact ₹**, or **Percentage %** with live validation.
  - Greedy **minimum-transfer settlement calculator** ("who owes whom in the fewest transfers") with one-click **Mark Settled** and timestamped settlement history.
  - Interactive charts (Spending by Category Donut & Paid vs Fair Share Bar Chart via Recharts).
  - WhatsApp Contri reminder generator, CSV export, and hash-encoded **Live Contri Snapshot Links** (`#shared-contri=...`).
- **Community Contri Tips**:
  - Travelers can submit hidden gems, budget hacks, food spots, safety tips, and route tips with upvoting and Admin moderation queue.

### 4. Admin Control Panel & Live Bot Studio
- Distinct Midnight Teal sidebar console accessible via the top **Admin Panel** button or `/?mode=admin` (default demo PIN: `1234`, plus a One-Click Demo Unlock).
- **Overview**: KPI metrics, AI chat activity area chart, Contri pool bar chart, and quick copy links.
- **AI Bot Studio**: Edit bot name, tone (`Friendly`, `Luxury`, `Backpacker`, `Concise`), currency (`INR ₹` / `USD $`), reply detail, greeting, global travel advisory banner, blocked keywords, maintenance mode, and custom Knowledge Base rules — with an embedded **Live Bot Test Sandbox**.
- **Chat Logs & Analytics**: Search and filter user/sandbox logs by feedback or flagged status.
- **Destinations CRUD**: Add, feature, or remove destinations (synced immediately to Explore and AI Chat).
- **Contri & Tips Moderation**: Inspect active Contri groups and approve, reject, or feature community tips.
- **Access & Share**: Configure Admin PIN, auto-approval rules, WhatsApp share note, JSON backup export, and demo data reset.

### 5. Shareable Links & Mobile Access
- Built-in **Share & Access Hub** with one-click copy links, live **QR codes**, and WhatsApp share buttons:
  - User Travel Guide: `/?view=explore`
  - AI Chatbot Direct: `/?view=chat`
  - Contri Split System: `/?view=contri` (or live `#shared-contri=...` snapshot)
  - Admin Control Panel: `/?mode=admin`

---

## Tech Stack
- **React 18** + **TypeScript** + **Vite 6**
- **Tailwind CSS** (custom warm alabaster, coastal teal & terracotta saffron theme)
- **Recharts** (interactive analytics & Contri breakdown charts)
- **Lucide React** (crisp icons)
- **qrcode.react** (in-app QR code sharing)
- **Client-side persistence** via `localStorage` with real-time cross-tab sync

---

## Getting Started

```bash
# Install dependencies
npm install

# Start the development server (accessible on localhost & your local Wi-Fi network)
npm run dev

# Build for production
npm run build
```

> On Windows PowerShell with restricted script execution policies, use `npm.cmd install`, `npm.cmd run dev`, and `npm.cmd run build`.

---

## Project Structure

```text
├── public/
│   └── images/              # Local destination photography & Kerala SVG illustration
├── src/
│   ├── components/
│   │   ├── AdminPanel.tsx           # Admin Control Panel & Bot Studio
│   │   ├── AdminPinModal.tsx        # Simple PIN / Demo Unlock modal
│   │   ├── ChatView.tsx             # AI-assisted travel chatbot
│   │   ├── CommunityView.tsx        # Community travel tips feed
│   │   ├── ContriView.tsx           # Group expense splitter & settlements
│   │   ├── DestinationDetailModal.tsx
│   │   ├── ExploreView.tsx          # Hero showcase & destination catalog
│   │   ├── MarkdownText.tsx         # Safe lightweight markdown renderer
│   │   ├── PlannerView.tsx          # Day-by-day trip itinerary builder
│   │   ├── ShareHubModal.tsx        # Shareable links, QR codes & WhatsApp
│   │   └── Toast.tsx                # Toast notifications
│   ├── data/
│   │   └── seed.ts                  # Seeded destinations, trips, Contri, KB & tips
│   ├── store/
│   │   └── useAppStore.ts           # localStorage-backed reactive state + tab sync
│   ├── utils/
│   │   ├── aiEngine.ts              # Built-in smart AI travel engine + LLM hook
│   │   ├── contri.ts                # Balances, debt simplification, CSV & WhatsApp
│   │   └── share.ts                 # URL share link & payload encoding helpers
│   ├── App.tsx
│   ├── main.tsx
│   ├── types.ts
│   └── index.css
├── index.html
├── package.json
├── tailwind.config.js
├── tsconfig.json
└── vite.config.ts
```

---

## Data & Privacy Note
All trips, Contri expenses, chat logs, and Admin settings are stored locally in your browser's `localStorage` for instant zero-backend setup. No API key is required for the built-in AI assistant; if you enable the optional Live Gemini API key setting in Admin, the key stays in your browser's local storage.
