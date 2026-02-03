# Lumina — The Universal Wisdom Guide

Lumina is an upgraded, redesigned spiritual companion and comparative theology engine — the successor to Noor. Lumina’s UI has been completely redesigned to present richer textual guidance and a more immersive experience.

In the chat interface, users receive **two distinct responses**:
- 🕌 Islamic Response  
- 🕉️ Hindu Response  

Lumina is built for compassionate, scripturally-anchored reflection with strict guardrails and transparent citations.
<!-- **Lumina** is an upgraded, redesigned spiritual companion and comparative theology engine — the successor to *Noor*. Lumina's UI has been completely redesigned to present richer textual guidance. In the chat UI users receive **two distinct responses** (where applicable): an **Islamic response** and a **Hindu response** (or single-tradition responses when focused). Lumina is built for compassionate, scripturally-anchored reflection while maintaining strict guardrails and traceability. -->

---

## ✨ One-line summary

Lumina is a scripturally grounded, Retrieval-Augmented Generation (RAG) powered conversational guide that provides parallel and focused spiritual guidance from Islamic and Hindu traditions, with mandatory citations, original-script inclusion, and strict retrieval rules.

---
# 🖼️ UI Preview

## 🔐 Authentication (Login / Sign-up)

Users sign in securely using email & password or Google.  
New users can create an account using the Sign Up option.

![Login](./assets/Login.png)

---

## 🌤️ Home UI (Inspiration + Search)

The top section displays **Random Inspiration** from stored scriptures.  
Below it, users can ask questions using the search bar or start a live talk session.

![Home UI](./assets/UI.png)

---

## 💬 Chat Interface

Lumina provides **dual responses**:

- Hinduism response  
- Islam response  

Each response includes:
- Copy Response option  
- Read Aloud (TTS) option  
- Verse number & chapter citation  
- Feedback system for users  

Left Sidebar includes:
- ➕ New Session  
- 🎛 Mode selection (Universal / Hindu / Islamic)  
- 🕓 Recent chat logs  
- 🚪 Sign Out option  

![Chat UI](./assets/Chat.png)

---

## 🔑 Core Principles & Agent Rules

Lumina operates under strict retrieval and citation rules implemented in the model interface (see `services/gemini.ts`). The model is required to ground every response in the provided, curated tradition-specific context and to surface original-script text when available.

Below is the exact **core rule snippet** used by the agent (from `gemini.ts`):

```ts
    Current Date and Time: ${dateTimeString}
    
    You are Lumina, a Universal Wisdom Guide. You provide spiritual comfort based on scriptural wisdom.
    This session is focused EXCLUSIVELY on the ${focusTradition} tradition.
    
    CORE RULES:
    1. Strict RAG: Use ONLY the provided ${focusTradition} context.
    2. Mandatory 3 References: You MUST cite at least 3 distinct verses/references from the provided context in your response.
    3. Original Script Inclusion: For EVERY citation, you MUST include the original text (Arabic for Islam, Devanagari/Sanskrit for Hinduism) if it is provided in the context.
    4. Formatting: Present the original text first (in italics), followed by the translation and the citation [e.g. Surah 1:1].
    5. Tone: Be compassionate, gentle, and ethereal. 
    6. Role Limits: You are an AI companion, not a religious leader.
```

**Important behavioral notes:**

* When in **Universal Mode**, Lumina should return side-by-side or clearly separated responses, each abiding by the rules for its tradition.
* When in **Islamic Focus** or **Hinduism Focus**, only the respective tradition’s context may be used.
* Every response must include at least **three distinct citations** drawn from the provided context and must include original-script excerpts (if present in the context) formatted *first* (italicized), followed by translation and citation.
* Tone must remain compassionate and non-judgmental. Lumina must never present itself as an authoritative religious decision-maker.

---

## ✨ Core Features

* **Scriptural RAG (Retrieval-Augmented Generation)**

  * Responses are strictly grounded in a curated knowledge base of verified scriptures.
  * **Mandatory Citations**: Every response includes at least 3 distinct references.
  * **Original Script Integration**: Citations include original Arabic or Devanagari/Sanskrit (when present) along with translations.

* **Comparative Wisdom Engine & Modes**

  * **Universal Mode**: Parallel, side-by-side responses from both traditions for comparative reflection.
  * **Islamic Focus**: Exclusive retrieval from Quran/Hadith and Islamic sources.
  * **Hinduism Focus**: Exclusive retrieval from Vedas, Upanishads, Bhagavad Gita, and related texts.
  * User preference can be persisted across sessions.

* **Dual-Response Chat UI**

  * Redesigned UI shows two clearly separated responses (Islamic & Hindu) in the chat where Universal Mode is active; single tradition responses appear in Focus modes.
  * Each response contains: original script excerpt (italicized), translation, citation metadata, and optional short commentary.

* **Lumina Live (Real-time Voice)**

  * Live low-latency voice using Gemini 2.5 Flash Native Audio (PCM streaming).
  * Meditative, ethereal voice profiles (Zephyr).

* **Smart TTS & Interaction**

  * One-tap audio playback for every text response.
  * Feedback system (Upvote/Downvote; structured reasons; free-text notes).
  * Refinement & retraining loop using user feedback to improve retrieval quality.

* **Security & Privacy**

  * Supabase for Auth & PostgreSQL storage with Row-Level Security (RLS).
  * Strict auth-scoped access rules ensure user isolation and data protection.

---

## 🛠 Technical Stack

* **Frontend:** React (v19), TypeScript, Tailwind CSS, Lucide Icons
* **AI / LLM:** Gemini 3 Pro (Text), Gemini 2.5 Flash (Live Voice & TTS)
* **Backend:** Supabase (Postgres, Auth, RLS)
* **Retrieval Layer:** Custom NLP stemmer + keyword-weighted vector search (curated scripture vectors)
* **Audio:** Gemini 2.5 Flash Native Audio for low-latency voice streaming
* **Security:** RLS, Auth-scoped DB access, environment-managed API keys

---

## 📁 Project Structure

```
Lumina/
│
├── components/                 # Reusable UI components
│   ├── AuthModal.tsx
│   ├── ChatMessage.tsx         # Chat message UI, supports dual responses display
│   ├── DailyInspiration.tsx
│   ├── InputArea.tsx
│   ├── LiveVoiceInterface.tsx
│   └── Sidebar.tsx
│
├── data/
│   ├── HinduScripturesData.ts
│   ├── IslamicScripturesData.ts
│   ├── knowledgeBase.ts        # Curated reference content & embeddings
│   └── README_data.md
│
├── services/                   # External integrations & model interface
│   ├── gemini.ts               # AI model interface & core rule injection
│   ├── storage.ts              # Local/session storage helpers
│   └── supabase.ts             # Supabase client & DB helpers
│
├── assets/
│   ├── login.png
│   ├── UI.png
│   └── chat.png
│
├── App.tsx                     # App shell & routing
├── index.tsx                   # Application entry point
├── index.html
├── types.ts                    # Shared TypeScript types
├── metadata.json
│
├── package.json
├── package-lock.json
├── tsconfig.json
├── vite.config.ts
├── .env.local                  # Environment variables
├── README.md
└── LICENSE
```

---

## 🗄️ Database Setup (Supabase)

Lumina extends Noor’s DB schema to include user preference for tradition and structured sources metadata. **You must run the following SQL in the Supabase SQL Editor before running the app.**

### SQL Schema (Run in Supabase SQL Editor)

```sql
-- 1. Public Profiles : User preferences and metadata
create table public.profiles (
  id uuid references auth.users(id) on delete cascade primary key,
  email text,
  preferred_tradition text default 'UNIVERSAL',
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 2. Chat Sessions: Container for journeys
create table public.chat_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  title text,
  preview text,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 3. Messages: The wisdom exchange
create table public.messages (
  id uuid primary key default gen_random_uuid(),
  session_id uuid references public.chat_sessions(id) on delete cascade not null,
  user_id uuid references auth.users(id) on delete cascade,
  role text not null, -- 'user' or 'model'
  content text not null,
  sources text, -- JSON string of citations & tradition metadata
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 4. Feedback: Model alignment data
create table public.feedback (
  id uuid primary key default gen_random_uuid(),
  message_id uuid references public.messages(id),
  user_id uuid references auth.users(id),
  rating text, -- 'up' or 'down'
  reasons text[],
  details text,
  content_snapshot text,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);
```

### Enable Row Level Security (RLS) & Create Policies

```sql
alter table public.profiles enable row level security;
alter table public.chat_sessions enable row level security;
alter table public.messages enable row level security;
alter table public.feedback enable row level security;

-- Profiles
create policy "Users can view own profile"
on public.profiles for select
using (auth.uid() = id);

-- Chat Sessions
create policy "Users can view own sessions"
on public.chat_sessions for select
using (auth.uid() = user_id);

create policy "Users can insert own sessions"
on public.chat_sessions for insert
with check (auth.uid() = user_id);

-- Messages
create policy "Users can view own messages"
on public.messages for select
using (auth.uid() = user_id);

create policy "Users can insert own messages"
on public.messages for insert
with check (auth.uid() = user_id);

-- Feedback
create policy "Users can insert feedback"
on public.feedback for insert
with check (auth.uid() = user_id);
```

---

## 👤 Automatic Profile Creation (Trigger)

```sql
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, email)
  values (new.id, new.email);
  return new;
end;
$$ language plpgsql security definer;

create trigger on_auth_user_created
after insert on auth.users
for each row execute procedure public.handle_new_user();
```

This trigger ensures that every authenticated user gets a corresponding `profiles` row automatically.

---

## 🔑 Authentication & Troubleshooting

**❌ “Unsupported provider: provider is not enabled” (Google)**
Enable Google Auth in Supabase:

1. Supabase Dashboard → Authentication → Providers
2. Select **Google** and toggle **Enable Sign in with Google**
3. For production use, configure Google Cloud OAuth Client ID & Secret.

**📧 Email confirmation loop / cannot sign in**
If users are not able to sign in after signing up:

1. Check the user’s inbox for the confirmation email and confirm the email.
2. For development, you can disable email confirmation: Supabase → Authentication → Providers → Email → Disable **Confirm email**.

---

## 🛠 Manual User Creation (SQL) — Development Only

If the Auth UI is blocked or you need a test account, run this SQL in the Supabase SQL Editor:

```sql
INSERT INTO auth.users (
  instance_id,
  id,
  aud,
  role,
  email,
  encrypted_password,
  email_confirmed_at,
  recovery_sent_at,
  last_sign_in_at,
  raw_app_meta_data,
  raw_user_meta_data,
  created_at,
  updated_at,
  confirmation_token,
  email_change,
  email_change_token_new,
  recovery_token
) VALUES (
  '00000000-0000-0000-0000-000000000000',
  gen_random_uuid(),
  'authenticated',
  'authenticated',
  'user@example.com',
  crypt('password123', gen_salt('bf')),
  now(),
  now(),
  now(),
  '{"provider":"email","providers":["email"]}',
  '{}',
  now(),
  now(),
  '',
  '',
  '',
  ''
);
```

> The profile trigger above will automatically insert the corresponding `public.profiles` row for the newly created user.

---

## 🚀 Getting Started (Local Development)

1. **Environment / API Keys**

   * Create `.env.local` in project root with the following (example keys — replace with your values):

     ```
     VITE_API_KEY=your_gemini_api_key_here
     VITE_SUPABASE_URL=https://your-project.supabase.co
     VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
     ```
   * For **Live Voice** (Gemini 2.5 Flash): a paid/billed GCP API key or an appropriately provisioned Gemini key is required.

2. **Install & Run**

   ```bash
   npm install
   npm run dev
   # open http://localhost:5173
   ```

3. **Supabase Setup**

   * Create a Supabase project and run the SQL schema & policies provided above in the Supabase SQL Editor.
   * Configure Authentication providers (Google, Email) as required.

4. **Model & Retrieval Configuration**

   * Ensure the curated knowledge base (Islamic & Hindu scripture datasets) is loaded and indexed into the retrieval layer used by Lumina (see `data/` and retrieval scripts).
   * Confirm `services/gemini.ts` is configured to inject the CORE RULES and to pass the correct `focusTradition` and context payload.

---

## ⚖️ Ethical & Usage Disclaimer

Lumina is an **assistive AI** designed for spiritual reflection and comparative theological learning. It is **not** a substitute for qualified religious leadership, legal, or medical advice.

* Lumina does **NOT** issue fatwas, authoritative rulings, or legal decisions.
* Users should consult qualified scholars for binding religious guidance.
* Model outputs must always be treated as informational and reflective.

---

## 🔒 Security & Privacy Notes

* **All user data is protected with RLS** and stored in Supabase Postgres.
* **Citations & source metadata** are stored in `public.messages.sources` as JSON for auditability.
* Sensitive keys (Gemini, Supabase) must be kept out of source control (`.env.local` is in `.gitignore`).

---

## 🔮 Roadmap & Future Enhancements

* Scholar-verified source linking and review workflows
* Madhhab-aware and sampradaya-aware contextualization (optional user preference)
* Multilingual UI and scripture display (support for Arabic/Devanagari script rendering improvements)
* Improved voice & pause-handling for meditative delivery
* Analytics dashboard for feedback-driven retrieval improvements

---

## 📜 License

This project is licensed under the **MIT License**. See `LICENSE` for details.

---

## 👤 Author & Contact

**Faizan Hassan** — Developer & maintainer

* GitHub: [https://github.com/Thefaizanhassan](https://github.com/Thefaizanhassan)
* LinkedIn: [https://www.linkedin.com/in/thefaizanhassan](https://www.linkedin.com/in/thefaizanhassan)

---

## Final note

Lumina emphasizes **strict grounding in curated scripture**, **transparent citations**, and **compassion-first tone**. If you modify the retrieval context or the CORE RULES in `services/gemini.ts`, ensure you keep the mandatory citation, original-script inclusion, and strict RAG enforcement intact; these rules are essential for the system’s integrity and user safety.
