# Yatra Saathi — AI Travel Guide & Group Contri Companion

An interactive, high-contrast **Dark Luxury (`Obsidian × Luminous Emerald × Electric Tangerine`)** travel guide web app featuring **Saathi AI**, a day-by-day **Trip Planner**, a full **Contri** group expense splitter & community tips system, **real-time cross-device Mobile ↔ PC live synchronization**, a **persistent hidden Admin Console**, and tactile hover animations.

---

## Latest Features & Architecture

### 1. Real-Time Cross-Device Sync (Mobile ↔ Laptop / PC)
- Built-in zero-dependency **Vite Live Sync Middleware** (`vite.config.ts`):
  - `GET /api/sync` — fetches the latest shared state
  - `POST /api/sync` — saves updates to `data/yatra-sync-db.json` with monotonic `syncVersion`
  - `GET /api/sync/events` — live **Server-Sent Events (SSE)** push channel so every mobile request appears on your laptop's Admin Console automatically in near real time!
  - Works on both `npm run dev` and `npm run preview` across all phones/laptops connected to your Wi-Fi network (`http://<your-ip>:5173`).
- Also supports **BroadcastChannel** (same-browser instant tab sync) + an optional **Cloud Sync REST URL** inside **Admin → Access & Share** (for public static deployments like Vercel/Netlify).

### 2. High-Contrast Dark Luxury UI & Interactive Hover Effects
- Deep **Obsidian Canvas** (`#090D12`), crisp elevated **Slate Cards** (`#111822`), high-contrast text (`#F5F8FC`), **Luminous Emerald** (`#10B981`) & **Electric Tangerine** (`#FF6B2C` → `#F59E0B`) accents.
- Brand-new split asymmetric hero with floating spotlight card, frosted-glass floating nav dock, and tactile hover effects (`.btn-sunset` / `.btn-indigo` shimmer sweeps, `.hover-lift` card elevation & glow, `.hover-glow-amber`, `.hover-glow-row`).

### 3. Persistent Hidden Private Admin Console
- Completely hidden from the regular user navbar, footer, Share Hub, and default bot answers.
- **Stays logged in across page reloads** (and remembers your active Admin tab!) using persistent `localStorage` session state until you explicitly click **Lock & Exit**.
- Access anytime via:
  - **Direct URL:** `/?mode=admin` or `#admin`
  - **Keyboard shortcut:** `Ctrl + Shift + A` (Windows) / `Cmd + Shift + A` (Mac)
  - **Mobile gesture:** Tap the **Yatra Saathi** logo **5 times quickly**

### 4. Upgraded AI Travel Chatbot (`Saathi AI`)
- Rich, warm conversational vocabulary across 4 tones (`Friendly`, `Luxury`, `Backpacker`, `Concise`) plus casual Hinglish intent parsing.
- Follow-up conversation memory, **Quick Trip Builder**, **Voice Input (mic)**, **Read Aloud (`Listen`)**, **Rephrase**, interactive action cards (**Save to Planner**, **Start Contri Group**), and optional Live Gemini API key hook.

### 5. Contri System & Community Tips
- **Equal / Exact ₹ / Percentage %** expense splitting, greedy **minimum-transfer settlement calculator**, one-click **Mark Settled**, Settlement History, interactive Recharts Donut & Bar charts, CSV export, WhatsApp reminders, and **Live Contri Snapshot Links** (`#shared-contri=...`).
- Community tips feed with upvoting, Admin moderation queue, and full Contri expense drill-down inside Admin.

---

## Getting Started

```bash
# Install dependencies
npm install

# Run locally with live cross-device sync (accessible on Wi-Fi too!)
npm run dev

# Build for production
npm run build

# Preview production build with live cross-device sync
npm run preview
```

> On Windows PowerShell with restricted script policies, use `npm.cmd install`, `npm.cmd run dev`, and `npm.cmd run build`.
