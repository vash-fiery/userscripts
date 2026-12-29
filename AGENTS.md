# Notes for coding agents

Rules for any coding agent working in this repository. Step-by-step guides
for common tasks are in [SKILLS.md](SKILLS.md): read the matching one before
you start.

Userscripts for Tampermonkey in Safari on iOS live in `scripts/` and are
published as written. That is the only target: don't add code, docs or site
copy for other userscript managers or browsers.

The website (Vite 8, React 19, Tailwind CSS v4, shadcn/ui) lives in `src/`
and deploys to Cloudflare Workers with the `cf` CLI, and to GitHub Pages
under `/userscripts/`. The README has the full layout and workflow.

## Commands

```sh
pnpm install
pnpm run dev      # site on :5173
pnpm run check    # lint, format check, script versions against origin/main,
                  # typecheck, build (CI runs the same)
pnpm run format   # Prettier (sorts Tailwind classes too)
pnpm exec cf deploy --prebuilt --dry-run   # validate the Worker build (after check)
pnpm exec playwright install --with-deps webkit   # once, before test:scripts
pnpm run test:scripts   # userscripts in WebKit on an emulated iPhone (CI: only
                        # when scripts/, tests/, playwright.config.ts or the
                        # Playwright version changes)
```

## Gotchas

- Bump `@version` on every published change to a script. Never rename a
  published script file, or change its `@name`, `@namespace`,
  `@downloadURL` or `@updateURL`: installed copies update from
  `raw.githubusercontent.com/.../main/scripts/<name>.user.js`. CI and
  `pnpm run check:scripts` (part of `pnpm run check`) fail on any of these.
- `pnpm run check:scripts` compares with your local `origin/main`: run
  `git fetch origin main` first. Without that ref it passes without checking
  anything.
- This is a `cf` project (`cloudflare.config.ts`): don't add a Wrangler
  config, and translate any Wrangler docs to `cf` commands.
- The site is dark only. Theme tokens are in `src/index.css`; the red
  accent is `--primary`. Add shadcn/ui components under
  `src/components/ui/` (`components.json` is set up for the shadcn CLI).
- The site can live under a base path (GitHub Pages). Write routes from the
  root and pass them to `<Link>`, or wrap raw URLs with `withBase()` from
  `src/lib/router.tsx`; never hard-code `/userscripts/`.
- Site data comes from the `virtual:userscripts` module built by
  `tools/userscripts.ts`; its type is `src/lib/userscript.ts`.
- Metadata blocks are parsed in two places: `parseMeta()` in
  `tools/userscripts.ts` (the site and the version check) and
  `parseMetadata()` in `tests/userscripts/harness.ts` (the tests). Keep them
  in step.
- The PR triage labeler takes the type label from the PR title's
  conventional prefix or first verb ("Fix…", "Add…", "Remove…",
  "Document…"), so start titles with a verb. "Update…" counts as an
  enhancement, even for a change to the docs.
- Workflows push to open PR branches: Format commits Prettier and ESLint
  fixes, and Update PRs merges `main` in. Fetch and merge the branch before
  pushing to it again.
- Keep TypeScript below 6.1 until `typescript-eslint` supports newer
  versions (see `.github/dependabot.yml`).

## Changing scripts

- Follow "Add a userscript" or "Change a userscript" in
  [SKILLS.md](SKILLS.md).
- Every script has a spec in `tests/userscripts/`. Update it with the script,
  and add one for a new script. Fixtures stand in for the real sites: don't
  let a test reach the network except for `@require`/`@resource` downloads.
