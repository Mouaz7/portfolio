<p align="center">
  <a href="https://mouazdev.vercel.app">
    <img src="public/brand/mouaz-logo.svg" width="88" alt="Mouaz Naji logo" />
  </a>
</p>

<h1 align="center">Mouaz Naji: Developer Portfolio</h1>

<p align="center">
  <strong>Projects, skills and experience, presented as a GitHub-style developer workspace.</strong><br />
  English · Svenska · العربية &nbsp;·&nbsp; light and dark &nbsp;·&nbsp; phone, tablet and desktop
</p>

<p align="center">
  <a href="https://mouazdev.vercel.app"><img src="https://img.shields.io/badge/Live-mouazdev.vercel.app-14b8a6?style=for-the-badge&logo=vercel&logoColor=white" alt="Live site" /></a>
</p>

<p align="center">
  <a href="https://github.com/Mouaz7/portfolio/actions/workflows/ci-cd.yml"><img src="https://github.com/Mouaz7/portfolio/actions/workflows/ci-cd.yml/badge.svg" alt="Quality checks" /></a>
  <a href="https://github.com/Mouaz7/portfolio/actions/workflows/codeql.yml"><img src="https://github.com/Mouaz7/portfolio/actions/workflows/codeql.yml/badge.svg" alt="CodeQL" /></a>
  <a href="https://github.com/Mouaz7/portfolio/actions/workflows/uptime.yml"><img src="https://github.com/Mouaz7/portfolio/actions/workflows/uptime.yml/badge.svg" alt="Uptime" /></a>
  <img src="https://img.shields.io/badge/Next.js-16-000000?logo=nextdotjs&logoColor=white" alt="Next.js 16" />
  <img src="https://img.shields.io/badge/React-19-149ECA?logo=react&logoColor=white" alt="React 19" />
  <img src="https://img.shields.io/badge/TypeScript-5.9-3178C6?logo=typescript&logoColor=white" alt="TypeScript 5.9" />
  <img src="https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?logo=tailwindcss&logoColor=white" alt="Tailwind CSS 4" />
  <img src="https://img.shields.io/badge/Supabase-Postgres-3FCF8E?logo=supabase&logoColor=white" alt="Supabase" />
</p>

<p align="center">
  <a href="#-features">Features</a> ·
  <a href="#-pages">Pages</a> ·
  <a href="#-how-it-works">How it works</a> ·
  <a href="#-tech-stack">Tech stack</a> ·
  <a href="#-quality-gates">Quality gates</a> ·
  <a href="#-getting-started">Getting started</a> ·
  <a href="#-scripts">Scripts</a> ·
  <a href="#-documentation">Documentation</a>
</p>

<p align="center">
  <a href="https://mouazdev.vercel.app">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="docs/assets/home-desktop-dark.webp" />
      <source media="(prefers-color-scheme: light)" srcset="docs/assets/home-desktop-light.webp" />
      <img src="docs/assets/home-desktop-dark.webp" width="100%" alt="The portfolio home page on a desktop: portrait, introduction, call-to-action buttons and capability cards over the animated ocean background" />
    </picture>
  </a>
</p>

---

## 👋 About

This is the source of my personal website. It shows who I am, what I work
with, where I have studied and worked, and the projects I have built.

It is built with Next.js and Supabase, runs on Vercel, and is designed to work
everywhere: new and old browsers, fast and slow devices, in three languages.

## ✨ Features

<table>
  <tr>
    <td width="50%" valign="top">
      <h3>🌊 Smooth on every device</h3>
      A shared WebGL ocean background at 60 fps. Desktops render it in a Web
      Worker, phones use their own wave shader, devices without GPU
      acceleration get a lighter crossfade, and anything unsupported falls back
      to CSS.
    </td>
    <td width="50%" valign="top">
      <h3>🌍 Three languages</h3>
      English, Swedish and Arabic with a right-to-left layout, plus light and
      dark mode that follows your system until you pick one, and layouts tuned
      for phones, tablets and desktops.
    </td>
  </tr>
  <tr>
    <td valign="top">
      <h3>🕰️ Works on old browsers</h3>
      Browsers older than Chrome 105, Firefox 115 or Safari 15.4 get a simple,
      readable version instead of a broken page. Generated legacy CSS and
      PostCSS fallbacks cover older CSS engines.
    </td>
    <td valign="top">
      <h3>⚡ Server-first</h3>
      Pages preload their content from Supabase on the server with cached,
      locale-aware loaders, and only fetch in the browser if that fails.
    </td>
  </tr>
  <tr>
    <td valign="top">
      <h3>🔒 Secure</h3>
      A strict per-request Content Security Policy, hardened HTTP headers, rate
      limits, optional Cloudflare Turnstile on the contact form and fail-closed
      checks of server secrets.
    </td>
    <td valign="top">
      <h3>🛡️ Respects privacy</h3>
      Errors are reported anonymously (cleaned message, page path, browser
      family) to the server log only. Reports contain no IP address, read no
      cookies and are never stored in a database.
      See the <a href="https://mouazdev.vercel.app/privacy">privacy page</a>.
    </td>
  </tr>
  <tr>
    <td valign="top">
      <h3>♿ Accessible</h3>
      Automated axe checks, keyboard focus handling, reduced motion,
      forced-colors mode and 400 % reflow are all tested.
    </td>
    <td valign="top">
      <h3>✅ Thoroughly tested</h3>
      Jest unit tests, Playwright in Chromium, Firefox and WebKit,
      pixel-locked screenshots, Lighthouse thresholds and database policy tests
      run on every pull request. See <a href="#-quality-gates">quality gates</a>.
    </td>
  </tr>
  <tr>
    <td valign="top">
      <h3>⌨️ Feels like GitHub</h3>
      Smooth page transitions with a header that stays put, loading skeletons
      shaped like the page, and keyboard shortcuts: <kbd>/</kbd> searches,
      <kbd>g</kbd> then <kbd>h</kbd> <kbd>s</kbd> <kbd>j</kbd> <kbd>p</kbd>
      <kbd>c</kbd> changes page and <kbd>?</kbd> lists them all.
    </td>
    <td valign="top">
      <h3>🖨️ Share and print</h3>
      Every page has its own share image for links in chats and social media,
      and Journey and Projects print as a clean, CV-style document.
    </td>
  </tr>
</table>

## 📱 Pages

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/assets/mobile-pages-dark.webp" />
    <source media="(prefers-color-scheme: light)" srcset="docs/assets/mobile-pages-light.webp" />
    <img src="docs/assets/mobile-pages-dark.webp" width="100%" alt="Home, Skills and Journey on a phone" />
  </picture>
  <br />
  <sub>Home, Skills and Journey on a phone</sub>
</p>

| Page | What you'll find |
| :-- | :-- |
| 🏠 **[Home](https://mouazdev.vercel.app)** | Introduction, roles, capabilities and a CV download. |
| 🧰 **[Skills](https://mouazdev.vercel.app/skills)** | Technologies grouped as repository cards. |
| 🧭 **[Journey](https://mouazdev.vercel.app/journey)** | Education and experience on a Git commit graph, with copyable commit hashes. |
| 📦 **[Projects](https://mouazdev.vercel.app/projects)** | GitHub repositories with search, filters, live stats and when each was last updated. |
| ✉️ **[Contact](https://mouazdev.vercel.app/contact)** | A contact form styled as a commit, plus social links. |
| 🔐 **[Privacy](https://mouazdev.vercel.app/privacy)** | What the site collects and why. |

## 🧩 How it works

```mermaid
flowchart LR
  Browser([Browser]) --> Proxy["proxy.ts<br/>language routing and nonce CSP"]
  Proxy --> Pages["Server-rendered pages<br/>cached, locale-aware loaders"]
  Pages --> DB[("Supabase Postgres<br/>row-level security")]
  Pages --> GitHub["GitHub API<br/>repository stats"]
  Browser --> API["Route handlers<br/>/api/*"]
  API --> Guard["Session, Turnstile,<br/>rate limits and leases"]
  Guard --> Storage[("Supabase Storage<br/>private files")]
  Guard --> Mail["SMTP"]
```

- **Pages** are rendered on the server with their content already loaded, so
  the first paint is complete. The browser only fetches data again if a server
  load fails.
- **Every page request** gets its own Content Security Policy nonce from
  `proxy.ts`, which also picks the language from the URL.
- **The contact form** goes through `/api/contact/prepare` and
  `/api/contact/send`: a short-lived session, optional Turnstile, rate limits
  and size checks run before anything is stored or sent.
- **Content edits** in Supabase reach the site at once: a database trigger
  calls `/api/internal/revalidate` through `pg_net`, which clears only the
  cached data for the table that changed.

The full picture, with data flow and every API route, is in the
[architecture guide](docs/architecture.md).

## 🧱 Tech stack

| | Technology |
| :-- | :-- |
| **Framework** | [Next.js 16](https://nextjs.org) (App Router) · [React 19](https://react.dev) · [TypeScript 5.9](https://www.typescriptlang.org) |
| **Styling** | [Tailwind CSS 4](https://tailwindcss.com) · CSS variables · CSS Modules |
| **Data** | [Supabase](https://supabase.com): Postgres with row-level security and private Storage |
| **Email** | [Nodemailer](https://nodemailer.com) over SMTP |
| **Hosting** | [Vercel](https://vercel.com) · Web Analytics · Speed Insights |
| **Testing** | [Jest](https://jestjs.io) · [React Testing Library](https://testing-library.com) · [Playwright](https://playwright.dev) with axe · [pgTAP](https://pgtap.org) |
| **Tooling** | ESLint · Knip · GitHub Actions · Dependabot · CodeQL · Gitleaks |

## ✅ Quality gates

These checks run on every pull request and every push to `main`.

| Check | What it guards |
| :-- | :-- |
| **Lint, types and dead code** | ESLint with zero warnings, `tsc --noEmit` and Knip. |
| **Unit tests** | Jest with coverage floors, stricter for `lib/security`. |
| **Design lock** | SHA-256 hashes of presentation components, CSS, fonts and key images, so the design cannot change by accident. |
| **Browser tests** | Playwright in Chromium, plus Firefox and WebKit for compatibility and legacy mode. Includes axe accessibility scans. |
| **Pixel lock** | 30 screenshots (pages, themes, phone and desktop) compared with approved references. |
| **Lighthouse** | Performance 0.8+, accessibility, best practices and SEO 0.9+, LCP under 2.5 s, TBT under 250 ms, CLS under 0.05. |
| **Motion performance** | Home and Skills on a throttled mid-range profile. LCP, long tasks and layout shift are compared with the build from before the change, so nothing gets slower. |
| **Database** | Migrations applied to an isolated Postgres and pgTAP tests of the row-level security policies. |
| **Supply chain** | `npm audit`, Gitleaks over the full history, a secret scan and a license audit. |
| **Code scanning** | CodeQL for JavaScript and TypeScript. |

A scheduled uptime check calls the production health endpoint every six hours.

## 🚀 Getting started

**You need** [Node.js 22.x](https://nodejs.org) and npm. For a local database
you also need the [Supabase CLI](https://supabase.com/docs/guides/local-development)
and Docker.

```bash
# 1. Clone and install
git clone https://github.com/Mouaz7/portfolio.git
cd portfolio
npm ci

# 2. Create your local settings, then fill in the values
cp .env.example .env.local

# 3. Start the development server
npm run dev
```

Open **[localhost:3000](http://localhost:3000)** once the terminal prints
`Public pages ready`.

> [!TIP]
> [`.env.example`](.env.example) explains every variable. The pages need a
> Supabase project and the contact form needs SMTP credentials. To use a local
> database instead, run `supabase start` and `supabase db reset` with the
> Supabase CLI; this applies `supabase/migrations` and `supabase/seed.sql`.

## 🧪 Scripts

| Command | What it does |
| :-- | :-- |
| `npm run dev` | Development server on port 3000. |
| `npm run verify` | Lint, types, unused code, design lock and unit tests. **Run before every push.** |
| `npm run verify:full` | `verify`, then the production build and the browser tests. |
| `npm run build` | Production build (generates the legacy CSS first). |
| `npm start` | Serve the production build. |
| `npm run test:ci` | Unit tests with coverage thresholds. |
| `npm run test:e2e` | Playwright browser tests. Build first, see the [testing guide](docs/testing-guide.md). |
| `npm run test:pixel-lock` | Compare the latest screenshots with the approved references. |
| `npm run test:lighthouse` | Lighthouse checks against a production build. |
| `npm run sync:projects` | Import new public GitHub repositories into Supabase. |

## 🗂️ Project structure

<details>
<summary>Show the folder layout</summary>

```text
.
├── app/              Routes, page shells, API route handlers, metadata and CSS
├── components/       UI components by feature (home, skills, journey, project, contact, …)
├── hooks/            Shared browser hooks (viewport fitting, media queries)
├── lib/              Server loaders, i18n, security, contact, projects and caching
│   ├── background/   WebGL ocean renderer, worker and fallbacks
│   └── telemetry/    Anonymous error reports
├── postcss/          CSS fallbacks for older browsers
├── tooling/          Build loader that lowers newer syntax for older Safari/iOS
├── scripts/          Dev server, project sync, design/pixel locks, performance and security checks
├── supabase/         Migrations, seed data, local config and database tests
├── __tests__/        Jest unit tests
├── tests/e2e/        Playwright browser tests
├── docs/             Maintainer documentation
├── public/           Static assets (brand, icons, images)
└── proxy.ts          Locale routing and the per-request Content Security Policy
```

</details>

## ☁️ Deployment

| | |
| :-- | :-- |
| **Hosting** | Vercel, in the Dublin region next to the database |
| **Production** | Every merge into `main` |
| **Previews** | One per pull request |
| **Content** | A Supabase database trigger refreshes the cached pages when content changes |
| **Checks** | The [quality gates](#-quality-gates) on every pull request and every push to `main` |
| **Updates** | Dependabot proposes dependency updates every week |

Full details: [Deployment and CI](docs/deployment.md).

## 📚 Documentation

| Document | Read it for |
| :-- | :-- |
| 🏗️ [Architecture](docs/architecture.md) | Routing, languages, rendering, the background, styling, data flow and API routes |
| 🗄️ [Database](docs/database.md) | Supabase tables, migrations, translations, the private CV and caching |
| ☁️ [Deployment and CI](docs/deployment.md) | Environment variables, Vercel, post-deploy checks and GitHub Actions |
| 🧪 [Testing guide](docs/testing-guide.md) | Jest, Playwright, design and pixel locks, visual and performance checks |
| 🔒 [Security](docs/security.md) | Content Security Policy, attachments, secret scanning and licenses |
| 🛡️ [Privacy data inventory](docs/privacy-data-inventory.md) | Every piece of data the site handles, and the source for `/privacy` |

All documents are listed in the [documentation hub](docs/README.md). To report
a vulnerability, see the [security policy](.github/SECURITY.md).

## 📄 License

Copyright © 2026 Mouaz Naji. All rights reserved.

- **Source code:** publicly visible, but **not open source**. See [LICENSE](LICENSE).
- **Personal and brand assets:** covered by [ASSETS_LICENSE.md](ASSETS_LICENSE.md).
- **Third-party libraries, fonts and icons:** keep their own licenses, listed in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

---

<p align="center">
  <sub>
    Built by <a href="https://github.com/Mouaz7"><strong>Mouaz Naji</strong></a> ·
    <a href="https://mouazdev.vercel.app">mouazdev.vercel.app</a> ·
    <a href="https://mouazdev.vercel.app/contact">Get in touch</a>
  </sub>
</p>
