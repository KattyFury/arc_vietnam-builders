## Implementation Plan: Arc Vietnam Bubbles

### Summary
A read-only community hub styled like cryptobubbles.net. Each bubble is an Arc Vietnam member shown as a circular PFP, with one small dot per project along the lower edge. A switch changes the board to project bubbles (logo/favicon with name below). No wallet, DeFi, or onchain activity.

### Architecture
- Blockchain: none. Scaffold wagmi/ConnectKit providers in src/main.tsx stay but are unused; no connect button.
- Contract: none.
- Data: JSON file in the repo (Arc House requires login, so no direct scraping). Member: id, name, avatar (optional URL), bio, tags[], projects[]. Project: name, url, optional logo.
- Frontend: React + Tailwind + framer-motion + lucide-react. Add d3-force for floating layout and collision. Bubbles are absolutely positioned DOM nodes (works with images, hover cards, focus).
- Look: Arc Dark; Space Grotesk display, DM Sans UI; restrained accent.
- Size: all bubbles the same diameter in both views; position from force layout only; no overlap.
- Person bubble: circular PFP (initials fallback), name below, one dot per project spaced along the bottom arc (cap ~6, then "+N").
- Project bubble: logo, else favicon from project domain, else letter tile; name below; owner in hover card.
- Interactions: hover card (name, bio, tags, project links; tap/focus on touch/keyboard); search by name/bio/project/tag; tag chips; "Builders only" toggle in person view.
- Share: src/lib/share.ts and installShareSync stay untouched.

### Files to Create/Modify
1. src/data/members.json - data file the user fills in; ships with clearly labeled placeholder entries.
2. src/data/types.ts - Member/Project types, loader/validator, derived tags and project list.
3. src/components/BubbleBoard.tsx - d3-force simulation, ResizeObserver sizing, bubble positioning, view transition.
4. src/components/MemberBubble.tsx - PFP circle with bottom-arc project dots and name label.
5. src/components/ProjectBubble.tsx - logo/favicon circle with project name.
6. src/components/HoverCard.tsx - floating card with bio, tags, project links; viewport-clamped, focusable.
7. src/components/Toolbar.tsx - People/Projects switch, search, tag chips, Builders only toggle.
8. src/lib/favicon.ts - URL to domain and favicon helpers, initials/color helpers.
9. src/App.tsx - layout: header with counts, toolbar, full-height board; holds view/search/tag state.
10. src/index.css - dark theme tokens, fonts, bubble styles.
11. index.html - title and font links.
12. package.json - add d3-force and @types/d3-force.

### Build Sequence
1. Add d3-force; set up Arc Dark theme and fonts.
2. Define types; create members.json with ~12 placeholders covering 0, 1, 2, 5+ projects.
3. Build favicon helpers, then MemberBubble and ProjectBubble statically; verify circle, dots, fallbacks.
4. Build BubbleBoard: uniform diameter computed from container and count, gentle drift + collision, smooth reflow on filter changes.
5. Add People/Projects switch with short transition.
6. Build HoverCard with viewport clamping, hover/focus/tap, links open in new tab with rel="noopener noreferrer".
7. Build Toolbar: search, tag chips, Builders only; dimmed bubbles non-interactive.
8. Polish: empty state, mobile layout, reduced motion, broken-image fallbacks, typecheck and lint.
9. Document how to add members/projects (comment in members.json and short note in app footer or README).

### Done When
- [ ] Page loads with no wallet prompt or onchain calls.
- [ ] Each member in members.json is one same-size circular PFP bubble, with initials fallback.
- [ ] Each bubble shows one dot per project along its lower arc; none if no projects.
- [ ] Switch shows one bubble per project with logo/favicon (letter-tile fallback) and name below.
- [ ] Bubbles never overlap; 150 items fit on desktop and mobile.
- [ ] Hover card shows name, bio, tags, working project links; also opens on tap and keyboard focus.
- [ ] Search and tag filters work in both views; Builders only works in person view.
- [ ] Adding an entry to src/data/members.json is all that is needed to add a bubble.
- [ ] bun run typecheck and bun run lint pass.
