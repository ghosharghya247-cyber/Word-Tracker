# 📖 Word Tracker

> A personal English → Bengali vocabulary companion with AI-powered translation, spaced-repetition flashcards, and an interactive AI tutor.

---

## Table of Contents

- [Overview](#overview)
- [Tech Stack](#tech-stack)
- [Features](#features)
  - [Authentication](#authentication)
  - [Dashboard](#dashboard)
  - [Add a Word](#add-a-word)
  - [My Words](#my-words)
  - [Flashcards (SRS)](#flashcards-srs)
  - [Practice with Rex](#practice-with-rex)
  - [Daily Discovery](#daily-discovery)
- [How It Works](#how-it-works)
  - [Word Enrichment Pipeline](#word-enrichment-pipeline)
  - [Spaced Repetition System (SRS)](#spaced-repetition-system-srs)
  - [AI Chat (Rex)](#ai-chat-rex)
  - [Daily Discovery Pipeline](#daily-discovery-pipeline)
- [Database Schema](#database-schema)
- [UI & Design System](#ui--design-system)
- [Project Structure](#project-structure)
- [Getting Started](#getting-started)
  - [Prerequisites](#prerequisites)
  - [Environment Variables](#environment-variables)
  - [Supabase Setup](#supabase-setup)
  - [Running Locally](#running-locally)

---

## Overview

Word Tracker is a full-stack Next.js web application designed for Bengali speakers who want to build their English vocabulary. You type an English word, and the app automatically:

1. **Checks spelling** and suggests a correction if needed.
2. **Translates** the word into Bengali (বাংলা).
3. **Fetches synonyms and antonyms** (up to 4 of each).
4. **Saves it to your personal library** in Supabase.
5. **Schedules it for spaced-repetition review** so you actually retain it.

Beyond manual word entry, an AI engine curates **5 new words per day** tailored to your level. An aggressive AI tutor named **Rex** lets you practice vocabulary through fill-in-the-blank exercises and open conversation.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | [Next.js 15](https://nextjs.org/) (App Router, React 19) |
| Language | TypeScript |
| Styling | Tailwind CSS v3 with a custom "Reading Theme" design system |
| Database & Auth | [Supabase](https://supabase.com/) (PostgreSQL + Row Level Security) |
| AI / LLM | [Groq API](https://console.groq.com/) (OpenAI-compatible) |
| Translation Fallback | [MyMemory Free API](https://mymemory.translated.net/) |
| Deployment | Any Node.js host (Vercel recommended) |

---

## Features

### Authentication

- **Sign Up** (`/signup`) — email + password registration via Supabase Auth.
- **Log In** (`/login`) — email + password sign-in.
- **Protected Routes** — all app pages redirect unauthenticated users to `/login` via Next.js middleware and server-side auth checks.
- **Logout** — one-click logout button available in every page's navbar.

---

### Dashboard

**Route:** `/dashboard`

The main hub of the application. Shows at a glance:

| Card | Description |
|---|---|
| **Words saved** | Total words in your vocabulary library |
| **Due for review** | How many flashcards are ready to be reviewed today |
| **Day streak** | Your current daily learning streak |

A **"Review now" banner** appears when words are due, linking directly to the Flashcards page.

Navigation links to **My Words**, **Flashcards**, and **Practice** are embedded as interactive cards with hover animations. The **Daily Discovery** section is rendered at the bottom of the dashboard.

---

### Add a Word

**Component:** `AddWordForm` (embedded in the Dashboard)

Type any English word and press **Add word**. The form:

1. Sends the word to the `/api/translate` backend endpoint.
2. If the word is **misspelled**, a correction hint appears inline — click it to auto-fill the correct spelling into the input.
3. If the word is **valid and new**, the word is saved along with its Bengali translation, synonyms, and antonyms. A green success toast confirms the save (e.g. `✓ "serendipity" → "দৈবঘটনা" saved!`).
4. If the word **already exists** in your list, a `409 Conflict` error is shown.
5. The word list refreshes automatically via `router.refresh()`.

---

### My Words

**Route:** `/my-words`

A full-page, alphabetically sorted list of every word you've saved. Each word card shows:

- **English word** (bold serif font)
- **Bengali translation** (gold accent colour)
- **Synonyms** — displayed as green pill badges
- **Antonyms** — displayed as rose/red pill badges
- **Date added**
- **Next review date** — highlighted in amber when the word is due for review
- **Review interval** — current SRS interval in days (e.g., `2d interval`)
- **Delete button** — removes the word with a loading spinner during deletion

The page is fully responsive:
- **Desktop**: table layout with all columns visible.
- **Mobile**: stacked card layout with synonyms/antonyms below the word.

---

### Flashcards (SRS)

**Route:** `/flashcards`

A spaced-repetition flashcard session using only the words that are **currently due for review**.

**How to use:**
1. A card shows the English word on the front. Click (or tap) the card to flip it.
2. The back reveals the Bengali translation and the current review interval.
3. Press **Remembered ✅** or **Forgot ❌**.
4. After all cards, a **Session Complete** screen shows your score (remembered vs. forgot) and a recap list.

**Progress bar** at the top shows how far through the deck you are (e.g. "Card 3 of 7 · 43% done").

If no words are due, a congratulatory "All caught up! 🎉" screen is shown.

---

### Practice with Rex

**Route:** `/practice`

A full-screen AI chat interface powered by **Rex**, your demanding English tutor.

**Rex's personality:** blunt, direct, and relentless — but genuinely focused on improvement. He responds in punchy ≤150-word replies, corrects mistakes firmly, and celebrates successes with a single word.

**Key interactions:**

| Action | What happens |
|---|---|
| **Type a message** | Rex responds using your saved vocabulary as context |
| **Generate Exercise** | Rex creates a fill-in-the-blank paragraph using 5 randomly picked words from your list |
| **Submit answers** | Rex scores your attempt (e.g. "3/5") and calls out every wrong answer |
| **Stop** | Cancels a streaming response mid-generation |

The chat is powered by **streaming SSE** (Server-Sent Events), so Rex's response streams in token by token with a live blinking cursor. A typing-dots animation shows while Rex is "thinking".

Rex always has access to your **latest saved vocabulary** — the system prompt is rebuilt fresh on every request.

---

### Daily Discovery

**Component:** `DailyDiscovery` (embedded in the Dashboard)

Every day at midnight (UTC), the AI generates a fresh list of **5 curated English words** tailored to your existing vocabulary level. The words include:

- The English word
- Its Bengali translation
- A short **reason** explaining why the word is worth learning

Each word card has an **"Add to my list"** button. Once clicked:
- A loading spinner appears.
- If added successfully, the button becomes a green **"Added! ✅"** badge.
- If the word is already in your list, it shows **"In list"** instead.

A live counter in the header tracks how many discovery words you've added today (e.g. `3 added today`).

While words are loading, animated **skeleton cards** are shown as placeholders. If the network fails, a retry button appears.

The discovery list is **cached in the `daily_discovery` Supabase table** (one row per user per day) so repeated page visits don't hit the AI API again.

---

## How It Works

### Word Enrichment Pipeline

When you submit a word via the Add Word form:

```
User submits word
        │
        ▼
POST /api/translate
        │
        ├─── Check for duplicates in Supabase (ilike match)
        │
        ├─── Call Groq LLM with a strict JSON-only prompt
        │         Returns: { spelling_correct, correct_spelling,
        │                   bengali_translation, synonyms[], antonyms[] }
        │
        ├─── If misspelled → return 422 with suggested spelling
        │
        ├─── If LLM fails → fall back to MyMemory free translation API
        │
        └─── Insert into Supabase `words` table
                  (english_word, bengali_translation, synonyms, antonyms,
                   next_review_date=NOW(), review_interval=1)
```

The LLM is instructed to respond with **pure JSON only** — no prose, no markdown. A regex extracts the first `{...}` block from the response as a safety net.

---

### Spaced Repetition System (SRS)

The SRS is implemented directly in the database using two update patterns:

**Remembered** (`PATCH /api/words/:id` with `{ action: "remembered" }`):
```sql
SET review_interval  = review_interval * 2,
    next_review_date = NOW() + (review_interval * 2 * INTERVAL '1 day')
```
The interval doubles on each successful recall (1 → 2 → 4 → 8 → 16 days...).

**Forgot** (`PATCH /api/words/:id` with `{ action: "forgot" }`):
```sql
SET review_interval  = 1,
    next_review_date = NOW() + INTERVAL '1 day'
```
The interval resets to 1 day, and the word is scheduled for tomorrow.

The Flashcards page only loads words where `next_review_date <= NOW()`, ordered by most-overdue first.

---

### AI Chat (Rex)

The `/api/chat` endpoint:

1. Authenticates the user via Supabase.
2. Fetches the user's full vocabulary list from Supabase.
3. Builds a system prompt embedding the vocabulary as a bullet list (`• word → translation`).
4. If `generateExercise: true`, replaces the last user message with a detailed fill-in-the-blank generation prompt using 5 randomly selected words.
5. Calls the Groq API with `stream: true`.
6. **Forwards the raw SSE stream** directly to the browser — no buffering, minimum latency.

The frontend (`ChatInterface`) reads the stream chunk by chunk, accumulates the `delta.content` from each `data:` line, and updates the last message in real time.

---

### Daily Discovery Pipeline

The `/api/daily-discovery` endpoint:

1. Checks the `daily_discovery` table for today's cached words (UTC date key).
2. If a cached entry exists → returns it immediately (no AI call).
3. If no entry exists → calls the Groq LLM, asking it to suggest 5 English words at an intermediate level that the user likely hasn't seen, each with a Bengali translation and a one-sentence reason.
4. Saves the result to `daily_discovery` (UNIQUE constraint on `user_id + discovery_date` prevents duplicates).
5. Returns the words to the frontend.

The `/api/daily-discovery/add` endpoint handles adding individual discovered words to the user's main `words` table, with duplicate-detection returning a `409` if the word already exists.

---

## Database Schema

### `public.words`

| Column | Type | Description |
|---|---|---|
| `id` | `UUID` | Primary key (auto-generated) |
| `user_id` | `UUID` | Foreign key → `auth.users(id)` |
| `english_word` | `TEXT` | The English word |
| `bengali_translation` | `TEXT` | Bengali translation |
| `synonyms` | `TEXT[]` | Up to 4 English synonyms |
| `antonyms` | `TEXT[]` | Up to 4 English antonyms |
| `created_at` | `TIMESTAMPTZ` | When the word was added |
| `next_review_date` | `TIMESTAMPTZ` | When the word is next due (SRS) |
| `review_interval` | `INTEGER` | Current SRS interval in days |

Row Level Security (RLS) is enabled — users can only read/write their own rows.

---

### `public.daily_discovery`

| Column | Type | Description |
|---|---|---|
| `id` | `UUID` | Primary key |
| `user_id` | `UUID` | Foreign key → `auth.users(id)` |
| `discovery_date` | `DATE` | UTC date (YYYY-MM-DD) |
| `words` | `JSONB` | Array of `{ english_word, bengali_translation, reason }` |
| `created_at` | `TIMESTAMPTZ` | Row creation timestamp |

Unique constraint on `(user_id, discovery_date)` ensures one discovery set per user per day.

---

## UI & Design System

Word Tracker uses a warm **"Reading Theme"** — designed to feel like a classic book or parchment journal.

### Color Palette

| Token | Value | Usage |
|---|---|---|
| `--parchment` | `#fdf8f0` | Page background |
| `--ink-primary` | `#2d1f0e` | Main text |
| `--ink-secondary` | `#5c3d1e` | Secondary text |
| `--ink-muted` | `#8a6a40` | Captions, metadata |
| `--accent-gold` | `#b07c3a` | Bengali text, accents |
| `--border-warm` | `#d4a96a` | Card borders |

### Typography

- **Headings / word labels**: Lora (Google Fonts, serif) — gives a literary, bookish feel.
- **Body text**: System sans-serif stack.
- **Monospace**: Used for fill-in-the-blank tokens in the Rex chat.

### Animations

- **`animate-slide-up`** — cards and content sections slide up on mount.
- **Stagger delays** (`stagger-1` through `stagger-5`) — dashboard sections animate in sequence.
- **`animate-fade-in`** — chat messages fade in as they appear.
- **`animate-bounce`** — typing indicator dots.
- **`animate-spin`** — loading spinners on buttons.
- **`animate-pulse`** — live status indicator on Daily Discovery, streaming cursor in Rex chat.
- **3D card flip** — Flashcard uses CSS `perspective` + `rotateY(180deg)` with a `0.55s cubic-bezier` transition.
- **Hover lift** — most interactive cards lift with `hover:-translate-y-0.5` and a warm shadow.

### Responsive Design

- **Desktop**: Full table view in My Words, side-by-side grid for Flashcards/Practice cards.
- **Mobile**: Cards stack vertically; synonym/antonym pills collapse into labelled groups; the My Words page switches to a card list view.

### Backgrounds

Each page has **ambient radial gradient "blobs"** in the corners (fixed, pointer-events-none, blurred) that give the parchment background a subtle warm glow. The navbar is `backdrop-blur-xl` with a translucent background.

---

## Project Structure

```
src/
├── app/
│   ├── page.tsx              # Landing page (/)
│   ├── layout.tsx            # Root layout
│   ├── globals.css           # Design system tokens + global styles
│   ├── auth/                 # Supabase auth callback handler
│   ├── login/                # Login page
│   ├── signup/               # Sign-up page
│   ├── dashboard/            # Main dashboard (/dashboard)
│   ├── my-words/             # Full vocabulary list (/my-words)
│   ├── flashcards/           # SRS flashcard session (/flashcards)
│   ├── practice/             # Rex AI tutor chat (/practice)
│   └── api/
│       ├── translate/        # POST — add word, spell-check, translate
│       ├── words/[id]/       # PATCH (SRS update) + DELETE
│       ├── chat/             # POST — Rex streaming chat
│       └── daily-discovery/
│           ├── route.ts      # GET — fetch/generate daily words
│           └── add/          # POST — add a discovery word to library
├── components/
│   ├── AddWordForm.tsx        # Word input form with spell-check UI
│   ├── WordsTable.tsx         # Vocabulary table (dashboard embed)
│   ├── FlashcardDeck.tsx      # 3D flip flashcard session
│   ├── ChatInterface.tsx      # Rex streaming chat UI
│   ├── DailyDiscovery.tsx     # Daily word discovery panel
│   ├── DeleteWordButton.tsx   # Client-side delete with optimistic UI
│   └── LogoutButton.tsx       # Supabase signOut button
├── types/
│   └── word.ts               # Word TypeScript interface
├── utils/
│   └── supabase/             # Supabase client (server + browser helpers)
└── middleware.ts             # Auth route protection via Supabase SSR
```

---

## Getting Started

### Prerequisites

- Node.js ≥ 18
- A [Supabase](https://supabase.com/) project (free tier works)
- A [Groq](https://console.groq.com/) API key (free tier available)

---

### Environment Variables

Create a `.env.local` file in the project root:

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key

GROQ_API_KEY=gsk_your_groq_api_key
```

---

### Supabase Setup

Run the following SQL in your Supabase **SQL Editor** (Dashboard → SQL Editor → New Query). You can use the provided `queries.sql` file:

```sql
-- 1. Create words table
CREATE TABLE IF NOT EXISTS public.words (
  id               UUID        DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id          UUID        NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  english_word     TEXT        NOT NULL,
  bengali_translation TEXT     NOT NULL,
  synonyms         TEXT[]      DEFAULT '{}',
  antonyms         TEXT[]      DEFAULT '{}',
  created_at       TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  next_review_date TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  review_interval  INTEGER     DEFAULT 1 NOT NULL
);

-- 2. Enable RLS and create policies
ALTER TABLE public.words ENABLE ROW LEVEL SECURITY;
-- (see queries.sql for full policy definitions)

-- 3. Create daily_discovery table
-- (see queries.sql for full schema)
```

> The full schema including all RLS policies and indexes is in [`queries.sql`](./queries.sql).

---

### Running Locally

```bash
# Install dependencies
npm install

# Start the development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) to see the app.

```bash
# Build for production
npm run build

# Start production server
npm start
```

---

## License

This project is private. All rights reserved.
