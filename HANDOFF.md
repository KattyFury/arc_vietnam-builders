# HANDOFF

Arc Vietnam Builder Bubbles: static React + Vite site. No wallet UI, no contract, no backend.

- Live: https://arc-vietnam-builders.kattyfury1403.workers.dev
- Repo: https://github.com/KattyFury/arc_vietnam-builders (branch `main`)
- Deploy (manual, a push does not deploy): `bunx vite build && npx wrangler deploy` (Cloudflare Workers static assets, `wrangler.jsonc`)
- Data: `src/data/members.json`

## Design

Own "soft bubble" style, approved 2026-12-01. It does not use the nguyen0xhieu design system.

- Light sky-blue background, accent 0x Blue `#1E6DF7`, ink `#16335F`
- Fonts: Baloo 2 (display), Nunito (UI), both with Vietnamese support
- `src/index.css`: `.soap` (glossy bubble rim), `.puff` (primary button), `.soft` (surface shadow)
- Colors: `tailwind.config.js` `arc.*` (`arc-bg` is the text color on accent buttons)
- The floating "Built with Arc Studio" badge was removed

## Known, not changed

- Many projects show a grey globe, likely the favicon service fallback (not verified).
- On mobile the header is tall and leaves a gap above the bubbles.
- `tsc --noEmit` reports one error in `scripts/compass-deploy.ts` (missing module, Studio script unused by the app).
