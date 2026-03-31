# RealSearch — AI Real Estate Agent

A productized, web-accessible real estate search app powered by Claude. Works for **any US location** — enter a city, neighborhood, or ZIP code and get a scored shortlist of listings via AI-powered live web search.

---

## Features

- **Buy or Rent mode** — applies the right criteria for each
- **Conversational AI search** — describe what you want in plain English
- **Live listings** — searches Zillow, Redfin, Apartments.com in real time
- **Streaming responses** — results appear as Claude works
- **Token-efficient** — lean prompts, HTML stripping, capped scrape depth
- **Configurable model** — defaults to Haiku (fast/cheap), upgrades to Sonnet in `.env`
- **Optional Bright Data** — enhanced scraping when configured

---

## Quick Start

### 1. Install dependencies

```bash
cd real-estate-agent
npm install
```

### 2. Configure environment

```bash
cp .env.example .env
```

Open `.env` and fill in:

```
ANTHROPIC_API_KEY=sk-ant-...          # Required — from console.anthropic.com
BRIGHT_DATA_API_KEY=                  # Optional — improves scraping quality
CLAUDE_MODEL=claude-haiku-4-5-20251001  # Optional — or use claude-sonnet-4-5
```

> **Getting your Anthropic API key:**
> 1. Go to [console.anthropic.com](https://console.anthropic.com)
> 2. Sign in → API Keys → Create Key
> 3. Paste it into `.env`

### 3. Run

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

---

## How It Works

1. User fills in the config sidebar (location, mode, price, beds/baths)
2. User types a message — e.g. "Find me 2BR/2BA rentals under $3,500 with parking"
3. The Next.js API route builds a parameterized system prompt and calls Claude
4. Claude uses two tools:
   - `search_web` — finds listings on Zillow/Redfin/Apartments.com
   - `fetch_page` — reads individual listing pages for full details
5. Claude eliminates listings that fail hard criteria, scores survivors 1–10, and returns a shortlist table
6. Results stream back to the UI in real time

---

## Token Efficiency Design

| Technique | Savings |
|-----------|---------|
| HTML stripping (scripts, nav, footer removed) | ~90% reduction vs raw HTML |
| 6,000 char cap per scraped page | Prevents runaway costs |
| Max 6 tool rounds per conversation turn | Bounded agentic loops |
| Haiku by default (vs Sonnet) | ~5x cheaper per token |
| Lean system prompt (no filler prose) | ~40% smaller vs verbose prompts |

---

## Production Deployment

### Vercel (recommended)

```bash
npm i -g vercel
vercel
```

Set environment variables in Vercel dashboard → Settings → Environment Variables.

### Other platforms

This is a standard Next.js app — deploy anywhere that supports Node.js:
- Railway, Render, Fly.io, AWS App Runner, etc.

---

## Project Structure

```
real-estate-agent/
├── app/
│   ├── page.tsx              # Main page (config sidebar + chat)
│   ├── layout.tsx            # Root layout
│   ├── globals.css           # Tailwind + custom styles
│   └── api/chat/route.ts     # Streaming API route (agentic loop)
├── components/
│   ├── ChatInterface.tsx     # Chat UI + SSE stream consumer
│   ├── MessageBubble.tsx     # Message rendering (markdown + tool pills)
│   └── SearchConfig.tsx      # Config sidebar
├── lib/
│   ├── prompts.ts            # Isomorphic system prompt builder
│   ├── tools.ts              # Claude tool definitions + executor
│   └── search.ts             # Web search + page scraping (Bright Data / fallback)
├── .env.example
└── README.md
```

---

## Customization

### Add a new city profile
The app is fully isomorphic — just type any US location in the sidebar. No code changes needed.

### Change default criteria
Edit `DEFAULT_CONFIG` in `app/page.tsx`.

### Add more tools
Define new tools in `lib/tools.ts` (tool definition + executor), then add them to the `TOOLS` array imported in the API route.

### Use a different model
Set `CLAUDE_MODEL` in `.env`. Any `claude-*` model ID works.
