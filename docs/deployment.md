# Deployment and CI

The site runs on Vercel (region `dub1`, set in `vercel.json`) and deploys
through Vercel's Git integration. GitHub Actions validates every change and
smoke tests every production deployment, but never deploys and stores no
Vercel token.

## Making a change

Every change goes through a pull request; nothing is pushed to `main`
directly:

1. Create a branch from `main` and commit the change.
2. Run `npm run verify` and `git diff --check` locally.
3. Open a pull request to `main`. Vercel builds a preview, and the Quality
   workflow runs (about 10 minutes, see
   [Continuous integration](#continuous-integration)).
4. When every blocking check is green, squash-merge. The branch is deleted
   automatically.
5. Vercel deploys `main` to production, and the
   [post-deploy smoke test](#post-deploy-smoke-post-deployyml) checks the live
   site. If it fails, [roll back](#rollback).

## Environment

[`.env.example`](../.env.example) is the maintained variable reference; real
`.env*` files are ignored by Git. Production needs at least:

```bash
SUPABASE_URL=
SUPABASE_PUBLISHABLE_KEY=
SUPABASE_SECRET_KEY=
CONTACT_TO=
SMTP_HOST=
SMTP_PORT=
SMTP_USER=
SMTP_PASS=
SMTP_SECURE=false
RATE_LIMIT_PEPPER=
SESSION_COOKIE_SECRET=
CRON_SECRET=
REVALIDATE_SECRET=
CV_STORAGE_BUCKET=private-cv
CV_STORAGE_OBJECT="cv/Cv .pdf"
```

The four security/automation secrets (`RATE_LIMIT_PEPPER`,
`SESSION_COOKIE_SECRET`, `CRON_SECRET`, `REVALIDATE_SECRET`) must be
independently generated, unique, non-placeholder values of at least 32 UTF-8
bytes (`openssl rand -hex 32`). `lib/security/production-config.ts` refuses to
start sensitive server modules otherwise; its errors name variables, never
values. Turnstile keys are optional. With all three Turnstile variables set,
an unverified request needs a captcha once half of the global daily budget is
used; without them that rule is off and the contact form keeps its whole
budget (50 messages a day). Contact attachments stay off unless
`CONTACT_ATTACHMENTS_ENABLED=true` and a scanner are configured (see
[Security](security.md#contact-attachments)).

## Vercel

1. Import the GitHub repository into Vercel and keep its Git integration
   linked.
2. Add the environment variables for Preview and Production separately.
   Preview and Production use separately scoped automation secrets.
3. Work on a branch, open a pull request and let the checks and the Vercel
   preview pass. Pushes to `main` create the production deployment; do not
   push to `main` directly.

`vercel.json` also registers the Production cron job
`/api/internal/contact-cleanup` at `0 3 * * *`, authenticated with
`Authorization: Bearer <CRON_SECRET>`.

After a deployment, the post-deploy smoke test covers `/api/health` and the
five main pages automatically. By hand, check:

- `/api/health` returns `{ "ok": true }`;
- `/api/internal/health` rejects unauthenticated requests and passes the
  Supabase check with the `CRON_SECRET` bearer token;
- `/api/cv` serves the PDF with `ETag`/`Last-Modified` and returns `304` for
  matching validators ([Database](database.md#private-cv));
- the main routes load in all three languages. Keep the previous successful
  deployment available for rollback.

### Rollback

A production deployment that fails the smoke test, or misbehaves later, is
rolled back with Vercel Instant Rollback: in the Vercel dashboard open
Deployments, pick the last good Production deployment and choose
"Instant Rollback" (or run `vercel rollback <deployment-url>`). It only moves
the production domains back to that build, so it takes seconds and needs no
new build. While rolled back, Vercel stops assigning new `main` deployments
to production; fix forward with a new pull request, then promote the fixed
deployment (or use "Undo Rollback") to resume automatic production
deployments. Database migrations are not rolled back with it; see
[Database](database.md#tracked-migrations).

Recommended Vercel WAF rate limits (create in log mode, inspect traffic, then
enforce with HTTP 429):

| Route | Limit |
| --- | ---: |
| `/api/contact/prepare`, `/api/contact/send` | 10 requests/minute/IP |
| `/api/github/repo-stats` | 30 requests/minute/IP |
| `/api/health`, `/api/internal/health` | 60 requests/minute/IP |

### Other hosts

The app is a normal Next.js server app (`npm ci`, `npm run build`,
`npm run start` on Node 22.x); do not convert it to a static export, because
the API routes, CV download and contact email need a server. Vercel and
Netlify client-IP headers are recognized automatically. Behind another reverse
proxy, set `TRUSTED_PROXY_IP_HEADER` only when that proxy strips incoming
copies of the header and writes it itself.

## Continuous integration

Five workflows live in `.github/workflows/`. Dependabot
(`.github/dependabot.yml`) opens one grouped pull request a month for npm
(patch and minor updates only; major versions are upgraded by hand) and one
for the SHA-pinned GitHub Actions in the workflows and in
`.github/actions/app-setup`.

### Quality (`ci-cd.yml`)

Runs on pushes to `main`, on pull requests to `main` and weekly (Monday
06:17 UTC, the `security` job only). Superseded runs are cancelled for pull
requests only; every commit on `main` runs in its own concurrency group and
gets a complete verdict. Every job installs with `npm ci` on Node 22.

All jobs start at once; none waits for another, so the wall time is that of
the slowest job (Lighthouse, about 10 minutes) instead of the old 20 to 27
minute serial run. The four browser jobs share one local composite action,
`.github/actions/app-setup`: it installs dependencies, starts an isolated
Supabase stack (in the background while npm and the browsers install) with
random CI-only secrets, installs only the Playwright browsers the job needs
(cached per Playwright version, runner OS release and browser set) and runs
the production build with `.next/cache` restored.

| Check name in GitHub | Job | Blocks? | About | What it checks |
| --- | --- | --- | --- | --- |
| `Isolated migrations and pgTAP` | `database` | yes | 2 min | Resets an isolated Supabase database and runs the pgTAP policy tests in `supabase/tests/`. |
| `Lint, types, dead code, design lock and unit tests` | `static` | yes | 1 min | `git diff --check`, ESLint (`--max-warnings=0`), TypeScript, Knip, the design lock and Jest with coverage thresholds. Same as `npm run verify`. |
| `Dependency audits, secret scans and licenses` | `security` | yes | 1 min | `npm audit --omit=dev --audit-level=high`, Gitleaks plus `scripts/scan-git-history.sh` over the reachable history, and the dependency-license inventory. The full-tree `npm audit` is advisory, see below. |
| `Browser tests (chromium 1/3)`, `(chromium 2/3)`, `(chromium 3/3)` | `e2e` | yes | 5 min each | The `chromium` Playwright project split into three shards. |
| `Firefox and WebKit compatibility` | `cross-browser` | yes | 5 min | The `firefox` and `webkit` Playwright projects. |
| `Accessibility and visual capture` | `visual` | yes (axe), no (pixel lock) | 7 min | The `visual` project (`accessibility.spec.ts`): axe in both themes, reflow, forced colours and focus checks block. The pixel lock then compares the screenshots, advisory only. |
| `Performance (lighthouse)` | `performance` | yes | 10 min | Lighthouse CI against the budgets below. |
| `Performance (motion)` | `performance` | yes | 6 min | The `performance` Playwright project (the CPU-throttled weak-device test), then the motion comparison against the base commit, built and measured on the same runner. |
| `All required checks` | `required` | yes | seconds | Succeeds only when every job above succeeded. |

Advisory (never fails the workflow, but always runs):

- **Pixel lock.** Every intended visual change, and every pair of parallel
  pull requests, changes screenshot hashes by design, so it no longer blocks.
  It writes a table of the changed or missing screenshots to the job summary,
  adds a `Pixel lock` warning annotation and uploads the screenshots as the
  `visual-verification` artifact. Review them before merging; if the change is
  intended, update the hashes in `scripts/check-pixel-lock.mjs` (see the
  [testing guide](testing-guide.md#design-lock-and-pixel-lock)).
- **Full-tree `npm audit --audit-level=high`.** Advisories in development
  tools do not reach the deployed app, so on pull requests and pushes they add
  a warning and a job summary note. The weekly scheduled run makes them
  blocking, so a failure there notifies the owner by e-mail.

Playwright retries a failed test once in CI and runs two workers per job.
Without `--project`, `npm run test:e2e` still runs every project locally.

Lighthouse gates: performance ≥ 0.80; accessibility, best practices and SEO
≥ 0.90; median LCP ≤ 2.5 s, TBT ≤ 250 ms, CLS ≤ 0.05. Byte budgets per page
(median transfer size): JavaScript ≤ 240 KB, CSS ≤ 52 KB, fonts ≤ 36 KB and
everything ≤ 600 KB, about 20% above the heaviest page in December 2026.
Screenshots (`visual-verification`), one Playwright report per job
(`playwright-report-chromium-1` to `-3`, `playwright-report-cross-browser`,
`playwright-report-visual`, `playwright-report-performance`), motion
measurements and Lighthouse reports are kept as workflow artifacts for seven
days. Details are in the [testing guide](testing-guide.md).

### Post-deploy smoke (`post-deploy.yml`)

Runs when Vercel reports a successful deployment to GitHub
(`deployment_status`) and the environment is `Production`. It retries
`/api/health` until it answers 200 (five attempts, 15 s apart), then runs
`tests/smoke/production.spec.ts` with its own config
(`tests/smoke/playwright.config.ts`, never part of `npm run test:e2e`): `/`,
`/skills`, `/journey`, `/projects` and `/contact` must answer below 400, stay
on the tested origin and show `#main-content`. Traces are uploaded when it
fails. It only reads (`contents: read`).

Deployment-specific Vercel URLs are behind Deployment Protection. To test the
exact deployment, create a "Protection Bypass for Automation" secret in Vercel
and store it as the `VERCEL_AUTOMATION_BYPASS_SECRET` repository secret; the
test exchanges it for a cookie on that host only. Without it the run tests the
production domain (`PRODUCTION_URL` repository variable, default
`https://mouazdev.vercel.app`) and says so in a notice.

A failed run shows on the deployed commit and in the Actions tab. GitHub sends
failure e-mails to whoever triggered the run, which here is the Vercel app, so
watch the commit status or the Actions tab after a merge. To run the smoke
test by hand: `npx playwright test -c tests/smoke/playwright.config.ts`
(set `PLAYWRIGHT_BASE_URL` to test another deployment).

### Other workflows

- `pr-checks.yml` validates semantic pull-request titles and reports the size
  of the change.
- `codeql.yml` runs CodeQL for JavaScript/TypeScript on pushes, pull requests
  and weekly. The analysis job is skipped while the repository is private.
- `uptime.yml` checks `https://mouazdev.vercel.app/api/health` every six
  hours; GitHub e-mails the owner when a scheduled run fails. When the
  `CRON_SECRET` repository secret is set (the same value as Vercel
  Production's `CRON_SECRET`), it also requires `/api/internal/health`, which
  queries Supabase, to answer 200; without that secret the step is skipped.
  GitHub pauses scheduled workflows after 60 days without repository activity.

### Project synchronization

Projects are synchronized locally with `npm run sync:projects` (see
[Database](database.md#project-sync)). Afterwards, call
`/api/internal/revalidate` for the `projects` tag (or wait for the cache
window) so the site shows the new projects.

## GitHub repository settings

These are owner settings in GitHub, not code. Verify them rather than assume;
this repository does not configure them itself.

- Protect `main` with a ruleset or branch protection: require pull requests
  and require these status checks (protection matches the check name, not
  the job id):
  - `All required checks` (the Quality workflow's aggregate job; it fails
    when any of `database`, `static`, `security`, `e2e`, `cross-browser`,
    `visual` or `performance` did not succeed), and
  - `Analyze JavaScript and TypeScript` (CodeQL).

  Requiring the individual checks instead also works:
  `Isolated migrations and pgTAP`,
  `Lint, types, dead code, design lock and unit tests`,
  `Dependency audits, secret scans and licenses`,
  `Browser tests (chromium 1/3)`, `Browser tests (chromium 2/3)`,
  `Browser tests (chromium 3/3)`, `Firefox and WebKit compatibility`,
  `Accessibility and visual capture`, `Performance (lighthouse)` and
  `Performance (motion)`. Do not require `Production smoke test`,
  `PR title convention` or `PR size information`: the first runs after the
  merge, the others are informational. Also require conversation
  resolution, and block force pushes and deletion.
- Enable secret scanning and push protection.
- Keep exactly one CodeQL setup: if the workflow is used, disable GitHub's
  Default setup.
- Fork pull requests get read-only permissions and no secrets.
- Optional repository secrets: `VERCEL_AUTOMATION_BYPASS_SECRET` (post-deploy
  smoke against the exact deployment) and `CRON_SECRET` (uptime check of
  `/api/internal/health`). Optional variable: `PRODUCTION_URL`.
