# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

Shaun's personal website, shaunpezeshki.com. Brain: `~/.superset/Projects/shaun/shaun-brain` (its row in `repos.md`, and "The website" in `me/overview.md`). Decisions about the site and its writing go there, not here. `DESIGN.md` and `PRODUCT.md` in this repo stay the source of truth for the look and the audience; the brain's `brand/README.md` copies them.

## Commands

Node 24, pinned in `.nvmrc` (Astro 7 needs 22.23.4 or newer). Run `nvm use` first if the build says Node is unsupported.

```bash
npm run dev          # Start dev server at localhost:4321
npm run build        # Production build into dist/
npm run preview      # Serve the production build locally
npm run deploy       # Build + wrangler deploy to Cloudflare
npm run audio        # Record audio for new posts and re-record posts whose text changed (Google TTS, needs z_google/service-google-key.json)
npm run check:audio  # List posts whose audio is missing or out of date; free, no Google call
npm run check:covers # Fail on any cover that isn't the cover shape; also runs before every build
```

**Every new post and every change to a post's spoken text (title or body) gets its audio recorded before it ships.** Run `npm run audio` after the edit and commit the new `.mp3` with it. It records only the posts that need it: `scripts/audio/hashes.json` remembers the text each file was recorded from, so frontmatter, search titles and link targets don't trigger a re-record. A post costs about $0.15 (about 5,000 characters on the Chirp 3 HD voice, $30 per million characters, usually inside Google's free monthly allowance).

Deploys are automatic: `.github/workflows/deploy.yml` deploys every push to `main` and rebuilds daily at 11:00 UTC, so a post dated in the future goes live on its date with no manual step. It needs the GitHub secrets `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` (`scripts/setup-auto-deploy.sh` sets the token). Before the build, it runs `npm run audio` and commits any new recordings to `main`, so a post Orbit or the GitHub editor pushes still gets audio. That step needs the secret `GOOGLE_TTS_KEY` (the contents of `z_google/service-google-key.json`); without it, the run only warns. `npm run deploy` still works from a Mac for a manual push.

## Architecture

**Astro 7 static site** on Cloudflare (a Worker serving `dist/` as static assets, see `wrangler.jsonc`). Markdown → content collection → `.astro` pages → static HTML. Almost no client JS: only the mobile nav toggle, the audio player, back to top, and lazy Disqus.

### Content pipeline

- Blog posts live in `src/blog/post-N.md` (plain Markdown). The `blog` collection in `src/content.config.ts` loads `post-*.md` only, so `post-49.md-draft` style files are ignored.
- Images: `src/blog/images/filename.jpg`, referenced in frontmatter and body as `./images/filename.jpg`. Astro optimizes them at build time. Raw HTML `<img>` tags in a post are not processed, so those images live in `public/images/blog/` and use `/images/blog/filename.jpg`. Prefer Markdown `![alt](./images/...)`.
- Covers (the frontmatter `image`): 1376 x 768. The site crops covers from the center: 16:10 on the Stories feature, 4:3 on story rows and on phones, 3:2 on the About timeline, and about 1.91:1 in link previews. So anything that must show sits in the center 1024 x 720.
- Diagrams: source HTML in `diagrams/post-N/`, drawn with the global `system-diagram` skill and rendered to PNG in `src/blog/images/`. To change one, edit its HTML and render again. `diagrams/diagram.config.json` holds this site's colors and the cover crops above; a drawn cover uses the skill's `cover` preset, and the render fails if the drawing leaves the safe area.
- Audio: `public/audio/{slug}.mp3`, made by `npm run audio` (see Commands). `AudioPlayer.astro` checks for the file at build time; no frontmatter needed.
- TikTok embeds in a post body load the TikTok script automatically on that post only.

### Post frontmatter schema

```yaml
---
title: "Post Title"
date: "YYYY-MM-DD"   # keep quoted; used verbatim for the URL
slug: "url-friendly-slug"
category: "Category Name"
excerpt: "Short description shown in listing"
image: "./images/filename.jpg"   # or "" if none
draft: false
tags:
  - Tag One
  - Tag Two
# Optional, for search only (the page keeps title and excerpt):
seoTitle: "Title Google shows, keyword first, 60 characters or fewer"
seoDescription: "Description Google shows when the excerpt runs past 160 characters or misses the keyword"
updated: "YYYY-MM-DD"   # last real edit; feeds dateModified and the sitemap
---
```

Tags also pick the three "Keep reading" stories (most shared tags first), so reuse existing tags where they fit.

Post URLs are `/{YYYY}/{MM}/{DD}/{slug}`. Drafts and future-dated posts are excluded at build time (`getPublishedPosts()` in `src/lib/posts.ts`).

### Pages (`src/pages/`)

- `index.astro`: homepage; "Stories" shows the latest 4 posts automatically
- `blog.astro`: newest story featured, then every story as rows grouped by year; `page/[page].astro` keeps old `/page/N` links working
- `category/[category]/[...page].astro`: `/category/{slug}` and `/category/{slug}/2`, 8 per page. Slugs keep `+`, but links, canonicals and the sitemap use the encoded form (`/category/lgbtq%2B/`) because Cloudflare redirects the raw `+`. Use `categoryUrl()`.
- `[yyyy]/[mm]/[dd]/[slug].astro`: single post
- `styleguide.astro`: every token and shared component, rendered with real posts (noindex, not in sitemap). Check UI changes here first.
- `rss.xml.ts`, `llms.txt.ts` (site map for AI assistants), sitemap via `@astrojs/sitemap` (story `lastmod` from frontmatter, in `astro.config.mjs`), `public/_redirects` for `/feed`

### Shared code

- `src/lib/posts.ts`: `getPublishedPosts`, `postUrl`, `categoryUrl`, `categorySlug`, `readingTime`, `formatDate`, `SITE`, `PERSON` (Person schema: technical strategist, Up High Studio, Columbus). Use these; don't rebuild URL or date logic in pages.
- Internal links always end in a slash (`/about/`, `/2026/05/04/slug/`), matching canonicals and how Cloudflare serves pages; a missing slash costs a redirect.
- SEO voice: professional (technical strategist, 16+ years, websites, systems and workflows). Not product-role framing, and don't lead with AI. Titles that include "Shaun Pezeshki" and story titles are used as written; other pages get " | Shaun Pezeshki". Category title tags and intros live in `CATEGORY_INFO` (`src/lib/posts.ts`); a new category needs an entry there.
- `src/layouts/BaseLayout.astro`: head/SEO/OG/JSON-LD, Google Analytics (skipped under Do Not Track), header, footer
- `src/components/*.astro`: Header, Footer, Button, Photo (every image goes through it), PageHero, SplitRow, TextRow, Quotes, PostFeature, PostRow, PostMeta, Moments, ContactBand, BackToTop, CategoryNav, Pagination, AudioPlayer, Comments (Disqus). See DESIGN.md for the visual rules.

### Styling

One global stylesheet, `src/styles/global.css`, with color tokens on `:root` (see `DESIGN.md`). Tailwind v3 runs through `postcss.config.js` for its base reset and `@tailwindcss/typography` (`prose`); nearly all styling is plain CSS classes. Never hardcode hex values outside `:root`.

### Numbering convention

Posts are numbered sequentially (`post-1.md` through current). The next post is one higher than the highest existing number in `src/blog/`.

## Design
Before designing a page or section, pull references with the `design-references` skill: the website row for pages, and the social row for OG images and share cards. The `impeccable` skill is installed here (`.claude/skills/impeccable`).

## Monitoring
The site is live: the custom domain in `wrangler.jsonc`, and `.github/workflows/deploy.yml` deploys it. Better Stack already checks the home page (monitor "shaunpezeshki.com", seen 2026-12-06). The daily rebuild pings a heartbeat only once the GitHub secret `BETTERSTACK_HEARTBEAT_URL` exists, and it doesn't yet. To turn it on, create a daily heartbeat through the `betterstack` MCP and save its URL as that secret (chief-of-staff `tools.md`, "Uptime monitoring").

## Go-live
Run the `go-live` skill whenever a change adds sign-ins, payments, trackers or sensitive data. The site already loads Google Analytics (`src/layouts/BaseLayout.astro`, skipped under Do Not Track) and Disqus (`src/components/Comments.astro`) with no consent banner, and there is no `docs/go-live.md` yet, so the first run is due now.

## Rules and what enforces them

Code Standard (`~/.claude/skills/code-standard/SKILL.md`): when Shaun corrects an agent, the correction becomes a check that fails, and gets a row here. "Judgment call" marks a rule no check can make.

| Rule | Enforced by | Added |
|---|---|---|
| Every post's frontmatter matches the schema above | The `blog` collection schema in `src/content.config.ts`: `npm run build` fails on a bad post | Before 2026-12-06 |
| Nothing deploys unless the site builds | The `npm run build` step before `wrangler deploy`, `.github/workflows/deploy.yml` | Before 2026-12-06 |
| `orbit-blog.json` stays valid, so Orbit can write posts here | `npm run check:orbit-blog` (`scripts/check-orbit-blog.mjs`); not in CI, run it by hand | Before 2026-12-06 |
| Keys and the Google service key stay out of git | `.gitignore` (`.env*`, `z_google/`) | Before 2026-12-06 |
| Every published post has audio that matches its current text | `npm run check:audio` fails on a missing or stale recording; the deploy workflow records them (warns until `GOOGLE_TTS_KEY` exists) | 2026-12-07 |
| The privacy policy names every tracker and third party the site loads | Judgment call (`src/pages/privacy-policy.astro`) | Before 2026-12-06 |
| Every cover has the cover shape (about 7:4, at least 1366 wide), so every crop shows it whole | `scripts/check-covers.mjs`, run before every `npm run build` (`prebuild`), so a bad cover stops the deploy | 2026-12-12 |
| A drawn cover keeps its drawing inside the area every crop shows | The `system-diagram` skill's `render.py` fails, using the crops in `diagrams/diagram.config.json` | 2026-12-12 |

## Checks
Run the checks for the size of the change (global CLAUDE.md, "Testing"). There are no tests and no linter; Prettier (`npm run format`) formats but nothing checks it.

| Size | What changed | Run |
|---|---|---|
| None | `CLAUDE.md`, `PRODUCT.md`, `DESIGN.md`, notes | Nothing |
| Small | A post, a page, a component, styles | `npm run build` (80 pages, about 50 seconds). Look at UI changes on `/styleguide/` with `npm run dev`. A post: `npm run audio` first, then `npm run check:audio` |
| Medium | `src/lib/`, `src/layouts/`, `src/content.config.ts`, `orbit-blog.json` | `npm run build`, then `npm run check:orbit-blog` (under a second) |
| Large | `package.json`, the lockfile, `.nvmrc`, `astro.config.mjs`, `tsconfig.json`, `wrangler.jsonc`, the workflow | `npm ci` (about 15 seconds), then the medium checks |

`npm run check` (`astro check`, the typecheck) fails today because `@astrojs/check` and `typescript` aren't in `package.json`. Installed without saving (2026-12-06), it reports 2 type errors in `src/components/AudioPlayer.astro` (`hidden` on `<svg>`). Adding the two packages and fixing those errors is its own change; then add it to the medium row.
