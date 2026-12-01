# Arc Vietnam Builder Bubbles

A community dashboard in the style of cryptobubbles.net. Every Arc Vietnam builder (a community member with at least one project) is a bubble with their profile picture, and each project they build appears as a small dot along the bottom of their bubble. A switch turns the board into one bubble per project, showing the project logo or favicon with its name below. Hover or tap a bubble to see the bio, tags and project links. Search by name, project or tag. Members without a project are not shown.

Built with [Arc Studio](https://studio.arc.io)

## Tech stack

- React, TypeScript, Vite
- Tailwind CSS
- d3-force for the floating bubble layout

## Adding members and projects

Use any of the four **+** bubbles in the board corners to add a person by pasting the text copied from their Arc House profile page (the name, X account and project websites are picked up automatically; a link alone cannot be read because Arc House needs a login), or to add a project to an existing person. Additions are saved in the visitor's browser only. In the Add dialog, **Copy members.json** copies the full updated file so you can paste it over `src/data/members.json` and publish it for everyone.

You can also edit the file directly. All content lives in `src/data/members.json`. Each member needs an `id` and a `name`. Optional fields: `avatar` (image URL, defaults to the member's X profile picture when `x` is set), `bio`, `tags`, `arcHouse` and `x` (profile URLs) and `projects` (each with `name`, `url` and an optional `logo`). Set `isSample` to `false` once the placeholder entries are replaced. Project favicons are loaded from each project's website when no `logo` is given.

## Development

Prerequisites: [Bun](https://bun.sh).

```bash
bun install
bun run dev        # start the dev server on port 5173
bun run check      # lint and typecheck
```

### Environment variables

None.
