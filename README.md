# Yatra Saathi — AI Travel Guide & Group Contri Companion

An interactive travel guide web app featuring a vibrant **Sunset Aurora / Twilight Indigo** UI, **Saathi AI** (conversational travel assistant with voice input, read-aloud, memory, and quick trip builder), a day-by-day **Trip Planner**, a full **Contri** group expense splitter & community tips system, real-time **User ↔ Admin live sync automations**, and a **hidden private Admin Console**.

---

## Highlights & Latest Upgrades

### 1. Redesigned Sunset Aurora Theme
- Modern airy Pearl Mist canvas with subtle atmospheric gradients, **Deep Twilight Indigo** (`#312E81` / `#4F46E5`) primary tokens, **Sunset Coral-Rose** (`#F43F5E`) & **Amber** (`#F59E0B`) accent CTAs, frosted-glass sticky navigation, and an **Obsidian Velvet** Admin Console sidebar.

### 2. Upgraded AI Travel Chatbot (`Saathi AI`)
- Richer, warmer conversational vocabulary across 4 configurable tones (`Friendly`, `Luxury`, `Backpacker`, `Concise`) plus casual Hinglish comprehension.
- **Follow-up memory** — remembers the destination you're discussing so prompts like *"what about veg food?"*, *"pack list?"*, or *"make it 5 days"* continue smoothly.
- **Interactive Quick Trip Builder** — pick Destination, Days, Travelers & Vibe right inside chat and craft a plan in one tap.
- **Voice Input (Web Speech API mic)**, **Read Aloud (text-to-speech)**, **Rephrase reply**, copy, multi-thread history, traveler name badge, and thumbs up/down feedback synced to Admin.
- Interactive action cards (**Save to Planner**, **Start Contri Group**, clickable Destination cards) and optional Live Gemini API key hook.

### 3. Live User ↔ Admin Sync & Automations
- Powered by **`BroadcastChannel` + `localStorage`** so every user action (chats, feedback, bookmarks, saved trips, Contri groups/expenses/settlements, and community tips) synchronizes automatically across open tabs in real time.
- **Live Sync & Trips** dashboard inside Admin displays:
  - Real-time **Activity Stream** with category filters (`chat`, `contri`, `trip`, `tip`, `bookmark`, `alert`, `feedback`)
  - **Sync Automations Engine** (toggle real-time tab sync, auto-log bookmarks, auto-track traveler profiles, and auto-flag high-spend Contri expenses above a custom ₹ threshold)
  - **Synced Traveler Profiles**, **Bookmarked Destinations**, and **User Trip Plans**
  - **Cross-Device Sync Link** (`#sync-state=...`) plus **JSON Backup Export & Import**

### 4. Hidden Private Admin Access
The Admin Panel button and links are completely hidden from the regular user navbar, footer, Share Hub, and default bot answers. Access the private Admin Console discreetly using any of:
- **Direct URL:** `/?mode=admin` or `#admin`
- **Keyboard shortcut:** `Ctrl + Shift + A` (Windows) / `Cmd + Shift + A` (Mac)
- **Mobile gesture:** Tap the **Yatra Saathi** logo **5 times quickly**

Default demo PIN is `1234` (changeable inside **Admin → Access & Share**).

### 5. Contri System & Community Tips
- Group expense tracking with **Equal / Exact ₹ / Percentage %** splits, greedy **minimum-transfer settlement calculator**, one-click **Mark Settled**, Settlement History, Recharts Donut & Bar charts, CSV export, WhatsApp reminders, and hash-encoded **Live Contri Snapshot Links** (`#shared-contri=...`).
- Community tips feed with upvoting and Admin moderation queue (plus auto-approve toggle).

---

## Tech Stack
- **React 18** + **TypeScript** + **Vite 6**
- **Tailwind CSS** (custom Sunset Aurora / Twilight Indigo palette)
- **Recharts** (analytics & Contri breakdown charts)
- **Lucide React** & **qrcode.react**
- **`BroadcastChannel` + `localStorage`** real-time state sync

---

## Getting Started

```bash
# Install dependencies
npm install

# Run locally (accessible on localhost & your local Wi-Fi network)
npm run dev

# Build for production
npm run build
```

> On Windows PowerShell with restricted script policies, use `npm.cmd install`, `npm.cmd run dev`, and `npm.cmd run build`.
