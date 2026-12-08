# HANDOFF

Arc Vietnam Builder Bubbles: React + Vite site on Cloudflare Workers. No wallet UI, no contract; one small report API.

- State (2026-12-08): everything below is live, committed and pushed.
- Language: all UI is Vietnamese (`lang="vi"`, title "Builder Arc VN", `community` in members.json = "Arc VN"; Hiếu dislikes "bong bóng" in text). Keep new text Vietnamese (Hiếu 2026-12-08).
- Live: https://avnb.0xhieu.xyz (custom domain; old https://arc-vietnam-builders.kattyfury1403.workers.dev still works)
- Repo: https://github.com/KattyFury/arc_vietnam-builders (branch `main`)
- Deploy (manual, a push does not deploy): `bunx vite build && npx wrangler deploy` (Cloudflare Workers static assets, `wrangler.jsonc`)
- Deploy token: `CF_API_TOKEN` + `CF_ACCOUNT_ID` in keys.env (account kattyfury1403). PC has no bun: use `npm i --legacy-peer-deps` (leaves an untracked `package-lock.json`).
- Data: `src/data/members.json` (2026-12-04: 78 builders, 82 projects; web3 project links from the 12-02 profile database, reviewed by Hiếu; 4 Circle staff not listed). Review sheet: `data/loc-vong-trong.csv` (local only).

## Hover (2026-12-03, live)
Buttons and links: blue fill + white text; bubbles keep only their wobble. Block at the end of the stylesheet; keep it last. Only a few elements mouse-over tested, no full visual pass.

## Layout, every screen (2026-12-04, live)
`components/boardLayout.ts`: biggest offset-row grid that fits everyone, never scrolls (Hiếu: more builders = smaller bubbles). With names: bubbles float around their place, 4 `+`. Compact (under 640px wide or cell under 70px): still honeycomb, no names, one `+`. Tested by Chrome emulation 360x640 to 2560x1300 (circles 40px to 150px). Names take height, so on small laptops the gain is small; hiding names until hover was offered to Hiếu, no answer yet.

## Export and avatars (2026-12-04, live)
- Camera button bottom right saves the board as PNG (`src/lib/exportBoard.ts`; site icons via `/api/icon`).
- All 78 avatars are stored in `public/avatars` (49 X pictures, 29 Arc House photos named `arc-<id>`, Hiếu 2026-12-04). They do not update by themselves. New members need an `avatar` there.
- unavatar.io allows about 25 uncached requests per IP per window. Never set `crossOrigin` on avatar images: it skips their cache (broke avatars once, fixed). Do not work around the limit; retry after it resets or ask Hiếu about another picture source.

## Stars (2026-12-04, live)
Stars under a bubble = Architect badge tier from the 12-02 data (`tier` in `members.json`, max 3; 10 none, 41 one, 27 two). Replaced the project dots. Does not update by itself.

## Reports (2026-12-04, live)
- Person popup -> Báo cáo. 4 reasons (`src/lib/reportReasons.ts`): not_owner, not_web3, more_projects (asks a website), wrong_info "Website nhầm thông tin" (asks a note, max 500 chars, D1 column `note` added 2026-12-08). The "not Vietnamese / farming points" reason was removed 2026-12-08.
- Admin: https://avnb.0xhieu.xyz/admin has NO password (Hiếu 2026-12-08): anyone with the link can read and delete reports. Worker secret `ADMIN_KEY` (`AVNB_ADMIN_KEY` in keys.env) is now only the salt for IP hashes.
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

## Known

- `tsc --noEmit` reports one error in `scripts/compass-deploy.ts` (missing module, Studio script unused by the app).

## Member database (local only)

`data/arc-house-members.db` (+ `.json` dump), PC only, gitignored: personal data, repo is public. 313 Arc House Vietnam profiles, taken 2026-12-02. Rebuild: `node scripts/build-members-db.mjs data/arc-house-members.json`. Arc House rejects replayed API requests (403, per-request nonce), so the dump was captured while opening each profile in the UI.

- The site counts 456 members; the Members tab lists only claimed + onboarded accounts (313).
- Tables: `members`, `answers`, `contributions`, `events` (`members.raw_json` has everything captured).
- Incomplete: the profile popup returns only the first few items (10 members cut on past events, 4 on contributions).
- The site shows name, X, Arc House link and projects from this database (Hiếu, 2026-12-04).
- Refresh: the in-page capture script was not saved; redo it in Chrome (open each `.user-card`, record the GraphQL responses).

## Project audit (2026-12-08)

All 82 project links checked (fetch + JS bundle scan for wallet/chain code, Chrome for unclear ones; dead links re-checked from the VPS). 20 problems written to /admin as reports (`ip_hash = 'audit-2026-12-08'`): 15 dead links, 2 personal profile pages (Link3, Linktree), 3 not the person's own (ave.ai, spheroiduniverse.io, arcbuilder.vercel.app = Lecter Vu's). The other 62 look like real web3 apps; ownership could only be confirmed where the page names the person (about 20). Deleting a report does not change the board: edit members.json and deploy.

## Next steps

0. Hiếu reviews the 20 audit reports and the pending submissions on /admin.

1. Check by hand since the last layout change: PC hover and click, camera button (a real file download was never confirmed, export not re-tested), a real phone.
2. Re-arrange the bubbles (planned 2026-12-05). Ask what decides order/size. Hiếu mentioned a full copy of each profile page; path unknown.
3. Hiếu to decide: list the 4 Circle staff? Some project links were dead or locked on 12-04 (see the review sheet).

## Gotchas

- Add (2026-12-08): plain form (name, X optional, Arc House link optional, project website + name; or a project for an existing person). It POSTs `/api/submit` into D1 table `submissions` (status pending, 10 per IP per hour). /admin "Chờ duyệt" (`Pending.tsx`) approves or deletes. The site merges `/api/additions`: approved people (id `sub-<n>`), then D1 table `changes` in order (`add` = approved new project, `replace` = approved profile edit, `remove`/`update` = admin Sửa/Xoá on a project). No redeploy needed for any of these.
- Profile popup has Sửa (all people) next to Báo cáo (members.json people only). Sửa opens `EditDialog.tsx` (name, X, Arc House, up to 10 projects) and sends kind `edit` to Chờ duyệt.
- /admin reports list the person's current projects with Sửa / Xoá (two-step confirm, `ProjectRow.tsx`); the report's own button is "Bỏ qua" (dismiss only); Sửa or Xoá on a project dismisses its report automatically. members.json is never changed by these: D1 `changes` overrides it.
- Hover: every bubble (first or next, card open or not) opens its card 0.7 s after the mouse first enters it (`OPEN_DELAY_MS`, Hiếu 2026-12-08). Floating bubbles slip from under a still mouse, so a slip under 260 ms does not restart the timer (that bug made 2 s feel like 3 s). Click opens at once. Approved people are not in members.json, so they have no Report button and no stored avatar (X avatar via unavatar). Old paste parser and localStorage additions removed.
- No `.env` and no environment variables. Setup: `bun install --frozen-lockfile`.
- The icon files were made by a one-off script that is not in the repo.
- Right after one deploy, a headless check got the page without CSS; a later check was fine (cause not confirmed).
- Not yet checked: initials inside a project's pop-up card, the icon on a real phone, hover wobble and button press.
