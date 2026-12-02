# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
# Development
npm run dev           # Start Next.js dev server
npm run dev:storybook # Start Storybook on port 6006

# Build
npm run build         # Build Next.js app
npm run build:storybook

# Testing
npm test              # Full suite: format check + lint + unit tests
npm run test:unit     # Jest unit tests only
npm run test:lint     # ESLint (zero warnings policy)
npm run test:check    # Prettier format check

# Fix
npm run fix           # Auto-fix formatting and lint issues
```

To run a single Jest test file:

```bash
npx jest path/to/test.js
```

## Architecture

Personal website (jamesdigioia.com) built on **Next.js 16 App Router** with MDX-based content. Uses **ES modules** (`"type": "module"` in package.json), **JavaScript with JSDoc types** (no TypeScript files), and **Tailwind CSS v4**.

### Path Aliases (jsconfig.json)

| Alias | Directory |
|-------|-----------|
| `@app/*` | `src/@app/*` |
| `@reading/*` | `src/@reading/*` |
| `@ui/*` | `src/@ui/*` |
| `@vault/*` | `src/@vault/*` |

### Module Structure

- **`src/@app/`** — App-wide config (API credentials, env vars)
- **`src/@reading/`** — Server component that fetches from external Reading List API
- **`src/@ui/`** — Reusable UI component library (atoms, layout, typography, server components)
- **`src/@vault/`** — Vault/notes system: MDX compilation via `next-mdx-remote`, routing, sitemap
- **`src/app/`** — Next.js App Router pages (catch-all `[[...slug]]` route, feeds, sitemap)

### Content Architecture

Content comes from multiple sources:
1. **Reading List API** — external reading list aggregation
2. **Vault notes** — MDX files compiled server-side via `next-mdx-remote`

The `@vault/` module handles vault/notes routing separately.

### Server vs. Client Components

- Most components are **server components** (import `server-only`)
- `@reading/server.js` and `@vault/server.js` are the primary server entry points
- Components in `src/@ui/server/` are explicitly server-side

### Storybook & Testing

- Storybook 10.x with `@storybook/nextjs` framework — used for component documentation
- CI publishes to **Chromatic** for visual regression testing (only changed stories)
- Jest uses `jsdom` environment with path alias mapping matching jsconfig.json

### Link Metadata

Link pages (`frontmatter.link`) display an embedded image fetched via `open-graph-scraper` in the `Embed` component in `src/@vault/page.js`. It returns `null` if no `og:image` is present or if scraping or fetching the image fails. Errors must be caught inside `Embed`: the surrounding `ErrorBoundary` does not catch errors during static prerendering, so a throw there fails the build. `getImageInfo` in `src/@ui/server/index.js` throws on a non-OK response rather than passing the body to `plaiceholder`.

### Key Config Notes

- `redirects.json` — comprehensive redirect rules loaded by `next.config.js`
- Static generation timeout: 120 seconds (content fetching can be slow)
- Remote image domains: `static.jamesdigioia.com`, `www.poynter.org`, YouTube, Blogspot
- Prettier config: `brookjs-prettier-config`
- ESLint: flat config (`eslint.config.js`), zero warnings enforced in CI

### Color Palette

Defined in `tailwind.config.cjs`. The greens in order from dark to light:

- `darkg: '#24331E'` — deep forest green; used for body text, backgrounds
- `midg: '#327820'` — mid green; used for heading text, active nav underlines
- `lightg: '#5e9639'` — sage green; used for interactive hover/focus states

### Layout Gotchas

The name card in `src/@ui/layout/Header.js` uses the `pin-center` utility
(`transform: translate(-50%, -50%)`), which creates a CSS containing block for any
`position: fixed` descendants. Fixed elements (e.g. the hamburger button, slide-in menu)
must be rendered outside the name card in the DOM or they will position relative to the
card instead of the viewport.

### Commits

Never commit directly to `main`. Always create a separate branch and
open a pull request.

Always run `npm test` before committing and fix any failures before proceeding.

Follow the Linus Torvalds style for git commit messages: subject line under 50 characters in imperative mood, blank line, then a prose body with lines wrapped at 72 characters that explains the *why* rather than just restating the diff. No bullet points. The 72-character line wrap applies to commit messages only, not to other files.

<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
