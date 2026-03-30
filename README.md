# React Component Agent

An AI-powered tool for building React components through natural language. Describe what you want, and GPT-4o generates the code with a live preview — right in your browser.

Built with Next.js 15, Sandpack, and the Vercel AI SDK.

## Features

- **AI Chat Interface** — Describe a component in plain English and get working React + Tailwind code back in real time
- **Live Preview** — Generated components render instantly in an isolated Sandpack sandbox
- **Save & Manage** — Name and save components to a local in-browser SQLite database, then reload and edit them later
- **Localization** — Manage translation strings across 6 locales (en, es, fr, de, ja, zh) and inject them into generated components via a `t()` helper
- **Quick Start Ideas** — Pre-built prompts for common components like contact forms, navbars, and hero sections

## Getting Started

```bash
npm install
npm run dev
```

Requires an OpenAI API key set as `OPENAI_API_KEY` in your environment.

## Tech Stack

- **Framework** — Next.js 15 (App Router)
- **AI** — GPT-4o via Vercel AI SDK
- **Preview** — Sandpack (CodeSandbox)
- **Storage** — sql.js (WebAssembly SQLite) with localStorage persistence
- **Styling** — Tailwind CSS v4
