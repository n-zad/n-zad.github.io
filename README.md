# Portfolio

My personal portfolio website. It is meant to show who I am, what I've done, and ways to get in touch, hopefully in a more interesting presentation than my LinkedIn profile or resume.

The site is built with [Astro](https://astro.build/) and TypeScript.

## Development

Install dependencies, then start the dev server:

```sh
npm install
npm run dev
```

The dev server runs at `http://localhost:4321`.

| Command | Action |
| --- | --- |
| `npm run dev` | Start the local dev server |
| `npm run build` | Build the production site to `dist/` |
| `npm run preview` | Preview the production build |
| `npm run check` | Type-check the project |

## Editing content

Page copy and the project list live in `src/data/content.json`. The dev server reloads when it changes; production builds bake it into static HTML. Projects go in either `projects.current` or `projects.past`; each list is shown newest first by its optional `timeline` dates. `src/data/content.ts` validates the file, so a typo or bad date fails the dev page and the build with the offending field named.

## Agent Skills

- `skills/clean-coding.SKILL.md` — implementation standards for readable, modular, self-documenting code.
- `skills/portfolio-website-content.SKILL.md` — content and information-architecture guidance for this portfolio.
- `skills/portfolio-ui-ux.SKILL.md` — visual and interaction preferences for this portfolio.

`AGENTS.md` holds the project-wide rules for development, testing, version control, and how completed work is reported.
