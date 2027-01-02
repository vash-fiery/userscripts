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
  `cloudflare.config.ts`, `site/worker.ts` and `site/public/_headers`. In the
  site, write links with `href()` from `site/src/lib/site.ts`.
- There is no client-side router. Each page is an HTML file listed in
  `site/src/prerender.tsx`, rendered at build time and hydrated in the browser,
  so the first render can't read `window`, the clock or the time zone.
- The site is dark only. Theme tokens are in `site/src/index.css`: `--primary`
  is for the one main action, and `--success` means "runs here". Add shadcn/ui
  components under `site/src/components/ui/` with `pnpm dlx shadcn add <name>`.
  They import `cn` from the npm package of that name, which shadcn publishes.
- The Worker's Content-Security-Policy (`site/public/_headers`) allows nothing
  from other sites and no inline scripts.
- Metadata blocks are parsed only by `tools/metadata.ts`, and match patterns
  only by `site/src/lib/match.ts`. The site, the tools and the tests share them.
- The README's script list is generated. Don't edit it by hand.
- Versions on the site come from git history, and are left out of a build
  from a shallow clone.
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
