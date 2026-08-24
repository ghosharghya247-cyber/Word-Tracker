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
  - [Needs Attention](#needs-attention)
  - [Practice with Rex](#practice-with-rex)
  - [Daily Discovery](#daily-discovery)
  - [Progress Analytics](#progress-analytics)
- [Word Mastery System](#word-mastery-system)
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
| **Total words** | Total words in your vocabulary library · shows overall accuracy % once reviews exist |
| **Mastered** | Words with ≥ 80% accuracy and interval ≥ 16 days · shows % of library |
| **Learning** | Words you've reviewed but haven't mastered yet |
| **Due today** | Flashcards ready to be reviewed right now |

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
- **Mastery badge** — colour-coded pill showing `New`, `Learning`, `Familiar`, or `Mastered`
- **Synonyms** — displayed as green pill badges
- **Antonyms** — displayed as rose/red pill badges
- **Date added**
- **Next review date** — highlighted in amber when the word is due for review
- **Review interval** — current SRS interval in days (e.g., `2d interval`)
- **Review accuracy** — shown as `N reviews · X% accuracy` once the word has been reviewed at least once
- **Delete button** — removes the word with a loading spinner during deletion

The page is fully responsive:
- **Desktop**: table layout with all columns visible.
- **Mobile**: stacked card layout with synonyms/antonyms below the word.

---

### Needs Attention

**Component:** `NeedsAttention` (embedded in Dashboard between stat grid and Add Word form)

A dashboard section that surfaces words that have been reviewed enough to produce reliable data and are demonstrably difficult for the user.

**Each weak word card shows:**
- Failure percentage (e.g. `67% failed`)
- A proportional bar coloured by severity (red > 70%, orange > 50%, light orange otherwise)
- English word → Bengali translation
- Correct / total review count (e.g. `1/3 correct`)
- Mastery badge

**CTAs:**
- **Practice weak words** → `/flashcards/weak` — a flashcard session containing only the weak words
- **Ask Rex** → `/practice/weak` — opens Rex with the weak words pre-loaded as focus context; Rex's opening message names the failing words and starts drilling immediately

**Empty / positive state:** If no words qualify as weak, the section shows "All words looking strong!" instead of disappearing.

---

### Flashcards (SRS)

**Route:** `/flashcards`

A spaced-repetition flashcard session using only the words that are **currently due for review**.

**How to use:**
1. A card shows the English word, its position in the deck, and a "Tap to reveal" hint.
2. Click the card (or press `Space`) to flip it and reveal the Bengali translation.
3. The back of the card shows the translation, current interval, accuracy, mastery badge, and **four rating buttons**:

| Button | Keyboard | Next interval | Counts as correct? |
|---|---|---|---|
| **Again** | `1` | 1 day (reset) | No |
| **Hard** | `2` | `max(1, floor(prev × 1.2))` | No |
| **Good** | `3` | `prev × 2` | Yes |
| **Easy** | `4` | `prev × 3` | Yes |

4. After all cards, a **Session Complete** screen shows:
   - Session success rate
   - Per-grade counts (Again / Hard / Good / Easy)
   - Recap list with each word's **projected mastery badge**

**Keyboard shortcuts** (desktop only, never active while typing in an input):
- `Space` — flip card
- `1` / `2` / `3` / `4` — rate Again / Hard / Good / Easy

**Progress bar** at the top shows how far through the deck you are (e.g. "Card 3 of 7 · 43% done").

Each rating button also previews the resulting interval (e.g. `2d` under Good) so the user can make an informed choice.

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

### Progress Analytics

**Route:** `/progress`

A learning analytics dashboard that summarizes your actual learning history without fabricating statistics.

**Sections:**
1. **Overview**: Total words, Mastered count, Currently learning, Total reviews completed, Overall accuracy %, and Current + Longest review streak.
2. **Vocabulary Growth**: Lightweight CSS bar chart displaying daily words added over the last 30 days.
3. **Review Activity**: Lightweight CSS bar chart displaying daily flashcard review count over the last 30 days.
4. **Mastery Distribution**: Segmented progress bar showing the breakdown of your library into `New`, `Learning`, `Familiar`, and `Mastered`.
5. **Most Difficult Words**: List of words you've missed the most (at least 2 reviews with misses). Clicking any word deep-links directly to its card on the `/my-words#id` page.

---

## Word Mastery System

Every word in your library has a **mastery level** derived entirely from its review history. Mastery is **never stored** — it is calculated on-the-fly from three counters that are updated each time you complete a flashcard review.

### The Four Levels

| Badge | Colour | Condition |
|---|---|---|
| 🔘 **New** | Grey | `review_count = 0` — word has never been reviewed |
| 🟡 **Learning** | Amber | Reviewed, but accuracy < 60% **or** `review_interval < 4 days` |
| 🔵 **Familiar** | Sky blue | Accuracy ≥ 60% **and** `review_interval` in [4, 16) days |
| 🟢 **Mastered** | Emerald | Accuracy ≥ 80% **and** `review_interval ≥ 16 days` |

*where accuracy = `correct_count / review_count`*

### Review Accuracy

Review accuracy is only shown when `review_count > 0`. Words with no review history display **no accuracy stat** — no data is fabricated.

### Where mastery appears

- **My Words** — each word card shows a mastery badge inline with the title.
- **Flashcards recap** — after a session, the recap list shows the **projected** mastery level for each word based on this session's result.
- **Dashboard stats** — the 4-card grid shows Mastered count, Learning count, and (when reviews exist) overall accuracy.
- **Needs Attention** — mastery badge shown next to each weak word.

### Weak-Word Detection

A word is classified as **weak** when all three conditions hold simultaneously:

| # | Condition | Rationale |
|---|---|---|
| 1 | `review_count >= 3` | Requires enough data — prevents triggering on one unlucky failure |
| 2 | `failure_rate > 0.40` | Failed more than 40% of all reviews (`failure_rate = (review_count - correct_count) / review_count`) |
| 3 | `review_interval <= 4` | Interval is still short — the word is not recovering through the SRS |

Weak words are sorted by a `weakScore` — failure rate (primary, descending) and review count (secondary) — so the most problematic words appear first.

```typescript
// src/types/word.ts
export function isWeakWord(word): boolean {
  if (word.review_count < 3) return false
  const failureRate = (word.review_count - word.correct_count) / word.review_count
  return failureRate > 0.40 && word.review_interval <= 4
}
```

This is a deterministic, data-only rule — no ML, no AI guesses.

### The derivation function (TypeScript)

```typescript
// src/types/word.ts
export function deriveMastery(word: Pick<Word, 'review_count' | 'correct_count' | 'review_interval'>): MasteryLevel {
  const { review_count, correct_count, review_interval } = word
  if (review_count === 0) return 'new'
  const accuracy = correct_count / review_count
  if (accuracy >= 0.8 && review_interval >= 16) return 'mastered'
  if (accuracy >= 0.6 && review_interval >= 4)  return 'familiar'
  return 'learning'
}
```

---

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

The SRS uses a lightweight 4-grade interval scheduler. Every review is handled by `PATCH /api/words/:id` with `{ rating: 'again' | 'hard' | 'good' | 'easy' }`.

#### Interval rules

| Rating | New interval | Mastery effect |
|---|---|---|
| **Again** | `1 day` (reset) | `correct_count` unchanged |
| **Hard** | `max(1, floor(prev × 1.2))` | `correct_count` unchanged |
| **Good** | `prev × 2` | `correct_count += 1` |
| **Easy** | `prev × 3` | `correct_count += 1` |

Every rating: `review_count += 1`, `last_reviewed_at = NOW()`.

#### Design rationale

- **Again and Hard do not increment `correct_count`** — the user is still struggling. Inflating accuracy with Hard answers would make mastery percentages dishonest.
- **No floating-point easiness factor** — SM-2's EF is powerful but opaque. Fixed multipliers are easy to reason about and document.
- **Interval preview** — each button shows the resulting interval (e.g. `2d`, `32d`) before the user commits, so the choice is informed.

#### Example progression (starting interval = 1 day)

```
Review 1 → Good  → 2d
Review 2 → Good  → 4d
Review 3 → Hard  → 4d  (× 1.2 = 4.8 → floor = 4)
Review 4 → Easy  → 12d
Review 5 → Good  → 24d  ← interval ≥ 16 + accuracy ≥ 80% → Mastered
```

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
| `review_count` | `INTEGER` | Total flashcard reviews attempted (default `0`) |
| `correct_count` | `INTEGER` | Reviews answered "Remembered" (default `0`) |
| `last_reviewed_at` | `TIMESTAMPTZ` | Timestamp of last review (`NULL` until first review) |

> **Mastery is derived, not stored.** The formula uses `review_count`, `correct_count`, and `review_interval` — see [Word Mastery System](#word-mastery-system).

Row Level Security (RLS) is enabled — users can only read/write their own rows.

> **Migration note:** The three mastery-tracking columns are added by `mastery_migration.sql`. Existing rows receive `review_count=0`, `correct_count=0`, `last_reviewed_at=NULL`, which correctly classifies all existing words as **New** (honest — no fabricated history).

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

### `public.word_reviews`

| Column | Type | Description |
|---|---|---|
| `id` | `UUID` | Primary key |
| `user_id` | `UUID` | Foreign key → `auth.users(id)` |
| `word_id` | `UUID` | Foreign key → `public.words(id)` |
| `rating` | `TEXT` | Rating given (`again`, `hard`, `good`, `easy`) |
| `reviewed_at` | `TIMESTAMPTZ` | Review timestamp |
| `previous_interval` | `INTEGER` | Review interval prior to this review (days) |
| `new_interval` | `INTEGER` | Calculated new interval (days) |

RLS enabled — users can only view and insert their own review records. Append-only history table created via `progress_migration.sql`.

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
│   ├── flashcards/           # SRS flashcard session (/flashcards, /flashcards/weak)
│   ├── practice/             # Rex AI tutor chat (/practice, /practice/weak)
│   ├── progress/             # Analytics dashboard (/progress)
│   └── api/
│       ├── translate/        # POST — add word, spell-check, translate
│       ├── words/[id]/       # PATCH (SRS update + review history log) + DELETE
│       ├── chat/             # POST — Rex streaming chat
│       └── daily-discovery/
│           ├── route.ts      # GET — fetch/generate daily words
│           └── add/          # POST — add a discovery word to library
├── components/
│   ├── AddWordForm.tsx        # Word input form with spell-check UI
│   ├── WordsTable.tsx         # Vocabulary table (dashboard embed)
│   ├── FlashcardDeck.tsx      # 3D flip flashcard — 4-grade rating system + keyboard shortcuts
│   ├── MasteryBadge.tsx       # Colour-coded mastery pill (New/Learning/Familiar/Mastered)
│   ├── NeedsAttention.tsx     # Weak words dashboard section
│   ├── ChatInterface.tsx      # Rex streaming chat UI
│   ├── DailyDiscovery.tsx     # Daily word discovery panel
│   ├── DeleteWordButton.tsx   # Client-side delete with optimistic UI
│   └── LogoutButton.tsx       # Supabase signOut button
├── lib/
│   └── progressStats.ts       # Pure functions for streaks, activity, distribution & growth
├── types/
│   └── word.ts               # Word TypeScript interface & weak-word logic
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

Run the following SQL files in your Supabase **SQL Editor** in order:

**Step 1 — Base schema** (`queries.sql`):
```sql
-- Create words table, enable RLS, create daily_discovery table
-- (see queries.sql for full schema)
```

**Step 2 — Mastery tracking columns** (`mastery_migration.sql`):
```sql
-- Adds review_count, correct_count, last_reviewed_at to words table
-- Safe for existing data — all existing rows default to review_count=0
ALTER TABLE public.words
  ADD COLUMN IF NOT EXISTS review_count     INTEGER     NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS correct_count    INTEGER     NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS last_reviewed_at TIMESTAMPTZ          DEFAULT NULL;
```

**Step 3 — Review history tracking** (`progress_migration.sql`):
```sql
-- Creates word_reviews table for detailed activity logging, charts & streaks
-- Safe for existing data — append-only history table
CREATE TABLE IF NOT EXISTS public.word_reviews (
  id                UUID        DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id           UUID        NOT NULL REFERENCES auth.users(id)   ON DELETE CASCADE,
  word_id           UUID        NOT NULL REFERENCES public.words(id)  ON DELETE CASCADE,
  rating            TEXT        NOT NULL CHECK (rating IN ('again', 'hard', 'good', 'easy')),
  reviewed_at       TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  previous_interval INTEGER     NOT NULL,
  new_interval      INTEGER     NOT NULL
);
```

> Run `queries.sql` first, then `mastery_migration.sql`. Running `mastery_migration.sql` on an empty database is also safe.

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
