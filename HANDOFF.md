# HANDOFF

Arc Vietnam Builder Bubbles: React + Vite site on Cloudflare Workers. No wallet UI, no contract; one small report API.

- Live: https://avnb.0xhieu.xyz (custom domain; old https://arc-vietnam-builders.kattyfury1403.workers.dev still works)
- Repo: https://github.com/KattyFury/arc_vietnam-builders (branch `main`)
- Deploy (manual, a push does not deploy): `bunx vite build && npx wrangler deploy` (Cloudflare Workers static assets, `wrangler.jsonc`)
- Deploy token: `CF_API_TOKEN` + `CF_ACCOUNT_ID` in keys.env (account kattyfury1403). PC has no bun: use `npm i --legacy-peer-deps` (leaves an untracked `package-lock.json`).
- Data: `src/data/members.json` (2026-12-04: 78 builders, 82 projects; web3 project links from the 12-02 profile database, reviewed by Hiếu; 4 Circle staff not listed). Review sheet: `data/loc-vong-trong.csv` (local only).

## Hover (2026-12-03, live)
Buttons and links: blue fill + white text; bubbles keep only their wobble. Block at the end of the stylesheet; keep it last. Only a few elements mouse-over tested, no full visual pass.
New `CF_API_TOKEN` in keys.env (2026-12-04): read check passed (`wrangler deployments list`, passed as `CLOUDFLARE_API_TOKEN`); no deploy run with it yet.

## Phone layout (2026-12-04, live)
Boards under 640px: still honeycomb, no names, one `+` at the end, everyone always on one screen, no minimum size (Hiếu: more builders = smaller bubbles; about 27px at 300 on a 390 wide phone) (`components/compactLayout.ts`). Tested in Chrome emulation 390x750 and 360x640, not on a real phone.

## Export and avatars (2026-12-04, live)
- Camera button bottom right saves the board as PNG (`src/lib/exportBoard.ts`; site icons via `/api/icon`).
- All 78 avatars are stored in `public/avatars` (49 X pictures, 29 Arc House photos named `arc-<id>`, Hiếu 2026-12-04). They do not update by themselves. New members need an `avatar` there.
- unavatar.io allows about 25 uncached requests per IP per window. Never set `crossOrigin` on avatar images: it skips their cache (broke avatars once, fixed). Do not work around the limit; retry after it resets or ask Hiếu about another picture source.

## Stars (2026-12-04, live)
Stars under a bubble = Architect badge tier from the 12-02 data (`tier` in `members.json`, max 3; 10 none, 41 one, 27 two). Replaced the project dots. Does not update by itself.

## Reports (2026-12-04, live)
- Person popup -> Report (4 reasons; "more projects" asks a website). Admin: https://avnb.0xhieu.xyz/admin, password = `AVNB_ADMIN_KEY` in keys.env (Worker secret `ADMIN_KEY`).
- Code: `worker/index.ts`, `worker/schema.sql`, `ReportDialog.tsx`, `Admin.tsx`. D1 `avnb-reports`; 10 reports per IP per hour. Reports only list; acting on one = edit `members.json` and deploy.

## Design

Own "soft bubble" style, approved 2026-12-01. It does not use the nguyen0xhieu design system.

- Light sky-blue background, accent 0x Blue `#1E6DF7`, ink `#16335F`
- Fonts: Baloo 2 (display), Nunito (UI), both with Vietnamese support
- `src/index.css`: `.soap` (glossy bubble rim), `.puff` (primary button), `.soft` (surface shadow)
- Colors: `tailwind.config.js` `arc.*` (`arc-bg` is the text color on accent buttons)
- The floating "Built with Arc Studio" badge was removed

## Icons

`public/`: blue bubble with "VN" in Baloo 2 800, stored as outlines (no font needed). `favicon.svg` is the vector master; `favicon.ico`, `apple-touch-icon.png`, `icon-192.png`, `icon-512.png` are renders of it (the app icons add a `#E3F1FF` square). `site.webmanifest` lists the app icons.

## Behaviour notes

- Favicon service: a site with no icon returns 404 with a 16px globe that still loads, so `isMissingFavicon` (`src/lib/favicon.ts`) treats it as missing and shows initials.
- A scrolling board uses `SCROLL_DENSITY` (`BubbleBoard.tsx`) so no gap opens above the bubbles.

## Known

- `tsc --noEmit` reports one error in `scripts/compass-deploy.ts` (missing module, Studio script unused by the app).

## Member database (local only)

`data/arc-house-members.db` (+ `.json` dump), PC only, gitignored: personal data, repo is public. 313 Arc House Vietnam profiles, taken 2026-12-02. Rebuild: `node scripts/build-members-db.mjs data/arc-house-members.json`. Arc House rejects replayed API requests (403, per-request nonce), so the dump was captured while opening each profile in the UI.

- The site counts 456 members; the Members tab lists only claimed + onboarded accounts (313).
- Tables: `members`, `answers`, `contributions`, `events` (`members.raw_json` has everything captured).
- Incomplete: the profile popup returns only the first few items (10 members cut on past events, 4 on contributions).
- The site shows name, X, Arc House link and projects from this database (Hiếu, 2026-12-04).
- Refresh: the in-page capture script was not saved; redo it in Chrome (open each `.user-card`, record the GraphQL responses).

## Next steps

1. Re-arrange the bubbles (planned 2026-12-05). Ask what decides order/size. Hiếu mentioned a full copy of each profile page; path unknown.
2. Hiếu to decide: list the 4 Circle staff? Some project links were dead or locked on 12-04 (see the review sheet).
3. Hiếu to check the 4 edge `+` bubbles on the live site (tuning: anchor strength 0.06 in `BubbleBoard.tsx`).

## Gotchas

- The in-app Add button saves to the visitor's browser only. To publish: use "Copy members.json", paste over `src/data/members.json`, commit, deploy.
- No `.env` and no environment variables. Setup: `bun install --frozen-lockfile`.
- The icon files were made by a one-off script that is not in the repo.
- Right after one deploy, a headless check got the page without CSS; a later check was fine (cause not confirmed).
- Not yet checked: initials inside a project's pop-up card, the icon on a real phone, hover wobble and button press.
