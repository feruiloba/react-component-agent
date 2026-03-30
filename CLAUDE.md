# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Build for production
npm run build

# Run linter
npm run lint
```

## Architecture

This is a Next.js 15 application with two main features:

### 1. AI Component Creator (Editor)
- **Chat interface**: `app/components/Editor.tsx` - Uses Vercel AI SDK (`@ai-sdk/react`) with `useChat` hook to communicate with OpenAI
- **API route**: `app/api/chat/route.ts` - Streams GPT-4o responses with a system prompt that guides component generation
- **Live preview**: `app/components/ComponentPreview.tsx` - Uses Sandpack (`@codesandbox/sandpack-react`) to render AI-generated React components in an isolated iframe with Tailwind CSS support
- **Locale communication**: Preview components can receive `LOCALE_CHANGE` messages via `window.postMessage` from `LocaleSelector`

### 2. Localization Manager
- **Table UI**: `app/components/LocalizationTable.tsx` - CRUD interface for managing translation strings
- **In-browser SQLite**: `app/lib/database.ts` - Uses `sql.js` (WebAssembly SQLite) with localStorage persistence
- **Singleton pattern**: `LocalizationDB` class provides database access; `Translations` class in `app/lib/translations.ts` adds caching layer

### Key Patterns
- All components are client-side (`'use client'`)
- Path alias `@/*` maps to project root
- Supported locales: en, es, fr, de, ja, zh (defined in `app/types/locale.ts`)
- Tailwind CSS v4 with PostCSS
