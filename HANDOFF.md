# HANDOFF

Builder Arc VN: a board of Arc Vietnam builders and their projects. React + Vite on Cloudflare Workers, plus a small API on D1. No wallet UI, no contract.

State 2026-12-09: everything below is live, committed and pushed (live: 68 builders, 73 projects). Older notes: `docs/archive/HANDOFF-2026-12-08.md`.

## Basics
- Live: https://avnb.0xhieu.xyz (also https://arc-vietnam-builders.kattyfury1403.workers.dev). Admin: https://avnb.0xhieu.xyz/admin
- Repo: https://github.com/KattyFury/arc_vietnam-builders (`main`)
- Deploy (a push does not deploy): `npx vite build` then `npx wrangler deploy` with `CLOUDFLARE_API_TOKEN=$CF_API_TOKEN CLOUDFLARE_ACCOUNT_ID=$CF_ACCOUNT_ID` from keys.env. PC has no bun: `npm i --legacy-peer-deps` (leaves an untracked `package-lock.json`).
- Local test: `npx wrangler dev --port 8799` serves `dist/` + worker + local D1 (`wrangler d1 execute avnb-reports --local --file worker/schema.sql` once).
- Right after a deploy, new API routes can 404 for about 30 s (propagation); recheck before calling it broken.
- All UI text is Vietnamese (`lang="vi"`, title "Builder Arc VN"). Hiếu dislikes "bong bóng" in text.

## Data
- Base list: `src/data/members.json` (79 builders from 2026-12-04, plus Lily Hoang added by hand 12-09; `tier` = stars; avatars in `public/avatars`, not auto-updated).
- D1 `avnb-reports` (`worker/schema.sql`) overrides it at runtime, no redeploy:
  - `submissions`: visitor adds/edits, `pending` until approved in /admin.
  - `changes`: applied in order after members.json: `add` (approved project), `replace` (approved profile edit), `remove`/`update` (old admin Sửa/Xoá, no longer written).
  - `reports`: unused since 2026-12-09 (Báo cáo removed); table left in place, empty.
- Add a person by hand: Arc House data is in local `data/arc-house-members.db` (X, picture, badges; no profile link: Arc House needs login, ask Hiếu). Stars = Architect badge tier, not points.
- Form-added people have no tier (the form has no field). After approving one, look up the X handle in the local DB (`badges` has "Architect Tier N") and set it: `wrangler d1 execute avnb-reports --remote --command "UPDATE submissions SET data = json_set(data,'$.tier',N) WHERE id=<id> AND kind='person'"`. Live at once, no deploy. Done 12-09 for sub-2, 3, 10, 11 (sub-1 has none). Open: automate (needs a public handle→tier list; Hiếu has not agreed).
- `/api/additions` returns approved people (id `sub-<n>`) + changes; `useRoster.ts` merges them. members.json is never rewritten by the site.

## Visitor features
- Hover a bubble 0.7 s (same for every bubble; `OPEN_DELAY_MS` in `App.tsx`) or click it: info card. Floating bubbles slip from under a still mouse; a slip under 260 ms does not restart the timer.
- Card button: Sửa (`EditDialog.tsx`: name, X, Arc House, up to 10 projects), goes to /admin. Báo cáo button, its admin tab and admin direct Sửa/Xoá were removed 2026-12-09 (Hiếu: useless); fixes now go through visitor Sửa + Duyệt.
- `+` bubble: add a person (name, X, Arc House, one project) or a project for someone. Goes to Chờ duyệt.
- Rate limit: 10 submissions per IP per hour.
- Camera button: PNG export (`src/lib/exportBoard.ts`; icons via `/api/icon`).

## Admin (/admin, no password)
- Chờ duyệt (`Pending.tsx`): Duyệt / Xoá for new people, new projects, profile edits. Same API works with curl: `POST /api/admin/submissions/<id>/approve`, `DELETE /api/admin/submissions/<id>`. Watch for the same person sent twice (12-09: Kha, kept the fuller one).
- No password (Hiếu, 2026-12-08): anyone with the link can approve or delete. Recommended putting it back; no answer yet. `ADMIN_KEY` secret (`AVNB_ADMIN_KEY` in keys.env) is now only the IP-hash salt.

## Project audit (2026-12-08)
All 82 links checked (fetch, JS bundle scan for wallet/chain code, Chrome for unclear pages, dead links re-checked from the VPS). 20 problems reported: 15 dead, 2 personal link pages, 3 not the person's (ave.ai, spheroiduniverse.io, arcbuilder.vercel.app). Hiếu handled all 20 (0 reports left). arc.cleanprivacy.org fails because the domain points at Railway without being added as a custom domain there (owner's fix).

## Next steps
1. Decide on the /admin password.
2. Hand checks never done: camera download; final 12-09 phone layout not yet seen on Hiếu's iPhone (checked headless at 390 px).
3. 31 projects still show initials (no icon, down, bot-blocked or emoji icon): set `logo` by hand if Hiếu sends them.
4. Re-arrange the bubbles (planned 12-05): ask what decides order and size.
5. List the 4 Circle staff? (Hiếu to decide.)

## Gotchas
- Approved visitor people have no stored avatar (X picture via unavatar).
- unavatar.io allows about 25 uncached requests per IP per window. Never set `crossOrigin` on avatar images (skips their cache).
- Project icons: `/api/icon` (worker) tries Google, then the site's own `<link rel=icon>`/favicon.ico, skips template icons (`TEMPLATE_ICONS` hashes, vite.svg), caches 1 day (misses 6 h). 404 = initials. 2026-12-09: 51/82 have an icon; the rest have none, inline emoji icons, or block bots: set `logo` by hand.
- Hover style: blue fill + white text block at the end of `src/index.css`; keep it last.
- Projects tab: same URL (no www/https/trailing slash) = one bubble; other owners in `coOwners`, card shows all names (`buildItems` in `data/types.ts`). Header count = unique projects.
- Layout (`components/boardLayout.ts`): grid that fits everyone without scrolling; compact mode (honeycomb, no names) under 640 px or cells under 70 px. Compact gap = 12% of the cell (`circleSize`); a short last row keeps the full-row columns so it nests.
- Design: own "soft bubble" style (approved 2026-12-01), not the nguyen0xhieu design system. Accent `#1E6DF7`, ink `#16335F`, Baloo 2 + Nunito.
- `tsc --noEmit` has one known error in `scripts/compass-deploy.ts` (unused Studio script).
- Local only, gitignored (personal data, public repo): `data/arc-house-members.db` (313 Arc House VN profiles, 12-02) and `data/loc-vong-trong.csv`.
