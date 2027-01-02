# Notes for coding agents

Rules for any coding agent working in this repository. Step-by-step guides
for common tasks are in [SKILLS.md](SKILLS.md): read the matching one before
you start.

Userscripts for Tampermonkey in Safari on iOS live in `scripts/` and are
published as written. That is the only target: don't add code, docs or site
copy for other userscript managers or browsers.

The website (Vite 8, React 19, Tailwind CSS v4, shadcn/ui) lives in `site/`.
One build is served by GitHub Pages and by a Cloudflare Worker, both under
`/userscripts/`. The README has the layout, deployment and workflows.

## Commands

```sh
pnpm install
pnpm run dev           # site at http://localhost:5173/userscripts/
pnpm run check         # format check, lint, typecheck, README list, script
                       # versions against origin/main, unit tests, build
pnpm run format        # Prettier (sorts Tailwind classes too)
pnpm run readme        # rewrites the README's script list
pnpm exec cf deploy --prebuilt --dry-run   # validate the Worker (after check)
pnpm exec playwright install --with-deps webkit   # once, before the two below
pnpm run test:scripts  # userscripts in WebKit on an emulated iPhone
pnpm run test:site     # the built Worker in the same WebKit
```

CI runs each WebKit suite only when the change can affect it.

## Gotchas

- Bump `@version` on every published change to a script. Never rename a
  published script file, or change its `@name`, `@namespace`,
  `@downloadURL` or `@updateURL`: installed copies update from
  `raw.githubusercontent.com/.../main/scripts/<name>.user.js`. CI and
  `pnpm run check:scripts` (part of `pnpm run check`) fail on any of these.
- `pnpm run check:scripts` compares with your local `origin/main`: run
  `git fetch origin main` first. Without that ref it passes without checking
  anything.
- The website's address is <https://vash-fiery.github.io/userscripts/>. The
  Worker is a copy that names it as canonical: don't link to workers.dev.
- This is a `cf` project (`cloudflare.config.ts`): don't add a Wrangler
  config, and translate any Wrangler docs to `cf` commands. The Cloudflare
  plugin looks for its config and `index.html` in Vite's root, so both stay at
  the top of the repository.
- The base path is set in `vite.config.ts`, and again for Cloudflare in
  `cloudflare.config.ts`, `site/worker.ts` and `site/public/_headers`.
- The site is one React app, with React Router. Every page is listed in
  `site/src/lib/page.ts`, rendered to its own HTML file at build time and
  hydrated in the browser, so the first render can't read `window`, the clock
  or the time zone. Use `<Link to="/…">` between pages, and a plain `<a>` with
  `href()` for files such as the scripts.
- The site is dark only: small cards of shadcn/ui components (`radix-nova`
  style) in the VashFX Ember theme: take colors from the tokens in
  `site/src/index.css`, and don't add others. Text is 14px, headings and
  fields included, code is 12px and badges are 11px: there are no other sizes. Versions,
  site matches, permissions and dates are always in a `Badge`, wherever they
  appear. Everything is
  compact on phones too: buttons are 24px high, rows 24px, card headers 32px and
  gaps 8px. Cards have no padding of their own: a `CardHeader` and the rows
  inside have it. Parts have a slight bevel: the `raised`, `raised-card` and
  `well` utilities. Add
  components under `site/src/components/ui/` with
  `pnpm dlx shadcn add <name>`, then bring them down to those sizes. Don't
  enlarge anything for touch: the `tap-area` utility widens what a finger hits.
  They import `cn` from the npm package of that name, which shadcn publishes.
- `site/src/index.css` holds the few parts of `shadcn/tailwind.css` that the
  components use, because the `shadcn` package brings its whole CLI along. If
  a new component uses a variant that isn't there, copy it over.
- The Worker's Content-Security-Policy (`site/public/_headers`) allows nothing
  from other sites and no inline scripts.
- Metadata blocks are parsed only by `tools/metadata.ts`, and match patterns
  only by `site/src/lib/match.ts`. The site, the tools and the tests share them.
- The README's script list is generated. Don't edit it by hand.
- Versions on the site come from git history. In CI, `tools/scripts.ts` fetches
  the rest of a shallow clone, as Cloudflare's is; elsewhere such a build leaves
  them out.
- The PR triage labeler takes the type label from the PR title's
  conventional prefix or first verb ("Fix…", "Add…", "Remove…",
  "Document…"), so start titles with a verb. "Update…" counts as an
  enhancement, even for a change to the docs.
- Workflows push to open PR branches: CI commits formatting fixes, Update PRs
  merges `main` in, and Auto-fix has Claude fix failed checks, review comments
  and conflicts. Fetch and merge the branch before pushing to it again.
- Two TypeScript versions are installed side by side. `tsc` is TypeScript 7.1,
  from `@typescript/native`. The `typescript` package is an alias of
  TypeScript 6 (`tsc6`), which `typescript-eslint` still needs: don't point it
  at 7 until `typescript-eslint` can run without 6.

## Changing scripts

- Follow "Add a userscript" or "Change a userscript" in
  [SKILLS.md](SKILLS.md).
- Every script has a spec in `tests/scripts/`. Update it with the script,
  and add one for a new script. Fixtures stand in for the real sites: don't
  let a test reach the network except for `@require`/`@resource` downloads.
