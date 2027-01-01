[![Website](https://img.shields.io/badge/site-github.io-dc2626)](https://vash-fiery.github.io/userscripts/)
[![CI](https://github.com/vash-fiery/userscripts/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/vash-fiery/userscripts/actions/workflows/ci.yml)
[![CodeQL](https://github.com/vash-fiery/userscripts/actions/workflows/codeql.yml/badge.svg?branch=main)](https://github.com/vash-fiery/userscripts/actions/workflows/codeql.yml)
[![Pages](https://github.com/vash-fiery/userscripts/actions/workflows/pages.yml/badge.svg?branch=main)](https://github.com/vash-fiery/userscripts/actions/workflows/pages.yml)
[![Update PRs](https://github.com/vash-fiery/userscripts/actions/workflows/update-prs.yml/badge.svg?branch=main)](https://github.com/vash-fiery/userscripts/actions/workflows/update-prs.yml)

# userscripts

A curated collection of userscripts, made for Tampermonkey in Safari on iOS,
and [the website](https://vash-fiery.github.io/userscripts/) that lists them.

## Install a script

1. Install [Tampermonkey](https://www.tampermonkey.net/) for Safari from the App Store and turn it on in Safari's extensions settings.
2. Open a script's **Install** link on [the website](https://vash-fiery.github.io/userscripts/) or below.
3. Review it and confirm on Tampermonkey's install page.

Installed scripts update automatically from `main` through their `@updateURL`.

## Scripts

| Script                                                                                                 | Description                                                                   | Install                                                                                                         |
| ------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| [Greasy Fork — shadcn/ui Dark](https://vash-fiery.github.io/userscripts/script/greasyfork-shadcn-dark) | A beveled, mobile-first dark theme for Greasy Fork.                           | [Install](https://raw.githubusercontent.com/vash-fiery/userscripts/main/scripts/greasyfork-shadcn-dark.user.js) |
| [Google SafeSearch Off](https://vash-fiery.github.io/userscripts/script/google-safesearch-off)         | Forces `safe=off` on every Google search.                                     | [Install](https://raw.githubusercontent.com/vash-fiery/userscripts/main/scripts/google-safesearch-off.user.js)  |
| [Raw Code Highlighter](https://vash-fiery.github.io/userscripts/script/raw-code-highlighter)           | Syntax-highlights raw code files, with beautify, line numbers, wrap and copy. | [Install](https://raw.githubusercontent.com/vash-fiery/userscripts/main/scripts/raw-code-highlighter.user.js)   |

## Repository layout

| Path                         | Purpose                                                                     |
| ---------------------------- | --------------------------------------------------------------------------- |
| `scripts/`                   | The userscripts, one `<name>.user.js` each. Published as written, no build. |
| `templates/template.user.js` | Starting point for a new script.                                            |
| `src/`                       | The website: React, Tailwind CSS v4 and shadcn/ui components.               |
| `public/`                    | Static files, `_headers` and screenshots (`public/screenshots/<name>/`).    |
| `tests/userscripts/`         | A WebKit spec for each script, and the harness that loads it.               |
| `playwright.config.ts`       | Settings for the WebKit tests, on an emulated iPhone 15.                    |
| `tools/userscripts.ts`       | Vite plugin that reads the scripts' metadata blocks for the site.           |
| `tools/check-scripts.ts`     | Checks that a changed script can still update installed copies.             |
| `cloudflare.config.ts`       | The Worker: assets only, with single-page-app routing.                      |
| `pnpm-workspace.yaml`        | pnpm settings: install-script allowlist and security overrides.             |
| `AGENTS.md`, `CLAUDE.md`     | Rules for coding agents; `CLAUDE.md` adds the ones for Claude.              |
| `SKILLS.md`                  | Step-by-step guides for common tasks.                                       |
| `.github/`                   | Workflows, Dependabot and labeler settings, and the pull request template.  |
| `.claude/agents/`            | The subagent that reviews changes to `scripts/`.                            |

## Development

Requires Node.js 26 (`.nvmrc`) and pnpm (the version in `package.json`).

```sh
pnpm install
pnpm run dev           # website at http://localhost:5173
pnpm run lint          # ESLint (site and userscripts)
pnpm run format        # Prettier, with the Tailwind class sorter
pnpm run typecheck     # tsc
pnpm run check:scripts # script versions, compared with origin/main
pnpm run build         # typecheck, then cf build into .cloudflare/output
pnpm run preview       # build and serve the Worker locally
pnpm run build:pages   # the GitHub Pages build, under /userscripts/, into dist/
pnpm run check         # lint, format check, script versions, typecheck and build
pnpm run test:scripts  # run the userscripts in WebKit on an emulated iPhone
```

On musl Linux such as Alpine, Cloudflare's `workerd` can't start, so
`pnpm run dev` skips the Cloudflare plugin and serves the site with Vite alone.
Worker code isn't exercised there, and `pnpm run preview` needs a glibc system.

### Userscript tests

`tests/userscripts/` runs each script in WebKit, Safari's engine, on an
emulated iPhone 15. The harness (`harness.ts`) loads a script the way
Tampermonkey does: it reads the metadata block, downloads `@require` and
`@resource` files, honours `@match`, `@include`, `@exclude`, `@noframes` and
`@run-at`, and provides the `GM_*` functions. Pages are served from fixtures, so the
tests never reach Google or Greasy Fork. Install WebKit once with
`pnpm exec playwright install --with-deps webkit`.

This is not Tampermonkey on a real iPhone: test there before publishing a
change. CI runs the tests when the scripts, their tests or the Playwright
version change, and uploads a report with an iPhone screenshot of each script.

## Website

Live at <https://vash-fiery.github.io/userscripts/>.

The site lists every script in `scripts/` with search, and gives each one a
page at `/script/<name>` with its screenshots, the sites it runs on, its
permissions, its source and its metadata block. Everything comes from the
metadata blocks, so a new script appears once it's committed.

Each script is also served at `/scripts/<name>.user.js`, which is what the
site's **Install** buttons link to.

Screenshots in `public/screenshots/<name>/` appear on that script's page in
file-name order; the file name is the caption (`01-settings-menu.png` shows
as "Settings menu").

### Deploying

It's built with the Cloudflare CLI (`cf`) as an assets-only Worker and
deployed by Cloudflare's Git integration (Workers Builds), not by a GitHub
workflow:

- every push to `main` runs `npm run build` and `npx cf deploy --prebuilt`;
- every other branch gets a preview from `npx cf previews deploy`, linked in
  a comment on its pull request.

Those commands are set in the Worker's **Settings → Build** in the Cloudflare
dashboard.

To deploy by hand: `pnpm exec cf auth login`, then `pnpm run deploy`.

The Pages workflow also publishes the site to GitHub Pages when a push to
`main` can change it. That build (`pnpm run build:pages`) sets Vite's `base` to
`/userscripts/` and leaves out the Cloudflare plugin; the router and links
add the base path through `withBase()` in `src/lib/router.tsx`. Pages has no
single-page-app fallback, so the workflow copies `index.html` to `404.html`.
Set **Settings → Pages → Source** to **GitHub Actions**.

## Continuous integration

| Workflow           | When                          | What it does                                                                                                                                                                                                          |
| ------------------ | ----------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| CI                 | pull requests, `main`         | ESLint, Prettier check, typecheck, script version check, build and a credential-free `cf deploy --dry-run` in one job; the userscript tests in WebKit when the scripts, their tests or the Playwright version change. |
| Format             | pull requests                 | Runs Prettier and `eslint --fix` on the PR branch in one job; another pushes the result.                                                                                                                              |
| PR triage          | pull requests                 | Adds labels and assigns the PR (see below).                                                                                                                                                                           |
| Update PRs         | `main`                        | Merges `main` into every open PR branch and starts CI on it (see below).                                                                                                                                              |
| Claude Code Review | pull requests                 | Reviews the PR and posts inline comments, as `claude[bot]`, for real problems only; silent when clean.                                                                                                                |
| Claude Code        | `@claude` mentions            | Runs Claude Code on an issue or pull request when a person, not a bot, asks. It commits, and opens pull requests for new branches, as `claude[bot]`.                                                                  |
| CodeQL             | pull requests, `main`, weekly | Security analysis of the TypeScript and the workflows. Skips pull requests that only change documentation or npm packages.                                                                                            |
| Pages              | `main`, manual                | Builds the site under `/userscripts/` and publishes it to GitHub Pages, unless only documentation or workflows changed.                                                                                               |

The **script version check** (`tools/check-scripts.ts`) fails when a published
script changes without a higher `@version`, or when its file name, `@name`,
`@namespace` or update URLs change: installed copies would stop updating.

**PR triage** gives every pull request:

- a **type label** from the title's conventional prefix (`fix:`,
  `feat(site):`) or its first verb: "Fix…" gives `bug`; "Add…", "Update…"
  give `enhancement`; "Remove…", "Bump…", "Refactor…" give `maintenance`;
  "Docs…" gives `documentation`. If the title doesn't say, a PR that only
  changes Markdown gets `documentation` and one that only changes CI,
  dotfiles or package manifests gets `maintenance`. Anything else gets
  `needs-triage`, which goes once a type is found.
- **area labels** from the changed files and branch
  (`.github/labeler.yml`): `userscript`, `website`, `documentation`,
  `github actions`, `dependencies`, `accessibility`, `claude`, and a label
  named after a bot author such as `dependabot`.
- an **assignee**: the author if they can push to the repository, otherwise
  the owner. Existing assignees are kept.

It also removes a Claude Code attribution footer from the description.
Labels are only ever added, so labels set by hand stay.

Triage and Format skip fork and Dependabot pull requests, which get a
read-only token; Dependabot labels and assigns its own PRs, and CI's Format
check still reports formatting.

Formatting runs the branch's own code, which nobody may have looked at yet on a
pull request from `claude[bot]`. So Format does that in a job with a read-only
token, and a second job, which runs nothing from the branch, pushes the result.

Update PRs skips fork branches, which it can't push to, and leaves a PR that
conflicts with `main` for you to update, with a warning in its run.

GitHub holds the workflow runs for a commit pushed with a workflow's own token
until someone approves them on the pull request. Update PRs starts CI itself, so
its results show without that. Claude Code pushes with the Claude app's token
instead, which GitHub doesn't hold.

Format pushes with the `FORMAT_TOKEN` Actions secret, so that all the checks run
on its commits: a fine-grained personal access token for this repository, with
only **Contents: Read and write**. Without the secret it uses the workflow's
token and starts CI itself. When the token expires, Format fails until you
replace the secret or delete it.

**Dependabot** checks npm packages and GitHub Actions weekly. Minor and patch
npm updates are grouped, one pull request for development packages and one for
the rest, and each major version gets its own. TypeScript 6.1 and later is
held back until `typescript-eslint` supports it.

## Adding a script

[SKILLS.md](SKILLS.md) has the detailed guides for adding, changing and
testing a script. In short:

1. Copy the template, using a lowercase, hyphenated name:

   ```sh
   cp templates/template.user.js scripts/my-script.user.js
   ```

2. Fill in the metadata block, and point `@downloadURL` and `@updateURL` at
   the new file name. Keep `@grant none` unless the script needs specific
   `GM_*` APIs, and list only those.
3. Add a row to the table above, and screenshots if you like.
4. Add `tests/userscripts/my-script.spec.ts`, with a fixture page for each
   site the script runs on, and run `pnpm run test:scripts`.
5. Bump `@version` on every published change so Tampermonkey picks up the update.
   Never change a published script's file name, `@name`, `@namespace`,
   `@downloadURL` or `@updateURL`.

## License

The repository is licensed under [GPL-3.0](LICENSE). Each script's
`@license` line states its own license: Greasy Fork — shadcn/ui Dark is MIT.
