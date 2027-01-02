# userscripts

Small userscripts for Tampermonkey in Safari on iPhone and iPad, and
[the website](https://vash-fiery.github.io/userscripts/) that lists them.

[![CI](https://github.com/vash-fiery/userscripts/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/vash-fiery/userscripts/actions/workflows/ci.yml)
[![CodeQL](https://github.com/vash-fiery/userscripts/actions/workflows/codeql.yml/badge.svg?branch=main)](https://github.com/vash-fiery/userscripts/actions/workflows/codeql.yml)

## Scripts

<!-- scripts:start -->

- **[Google SafeSearch Off](https://vash-fiery.github.io/userscripts/script/google-safesearch-off)** ([install](https://vash-fiery.github.io/userscripts/scripts/google-safesearch-off.user.js))
  Forces safe=off on every Google search, including searches from the address bar, the search box and in-page navigation.
- **[Greasy Fork — shadcn/ui Dark](https://vash-fiery.github.io/userscripts/script/greasyfork-shadcn-dark)** ([install](https://vash-fiery.github.io/userscripts/scripts/greasyfork-shadcn-dark.user.js))
  A beveled, mobile-first dark theme for Greasy Fork built on shadcn/ui's zinc dark tokens and Tailwind's spacing, radius and type scale.
- **[Raw Code Highlighter](https://vash-fiery.github.io/userscripts/script/raw-code-highlighter)** ([install](https://vash-fiery.github.io/userscripts/scripts/raw-code-highlighter.user.js))
  Syntax-highlights raw code files (CSS, JS, JSON, XML, YAML, etc.) on any site, with beautify, line numbers, wrap, and copy. Can also highlight code blocks on regular pages.

<!-- scripts:end -->

To install one:

1. Get [Tampermonkey](https://www.tampermonkey.net/?browser=safari) for Safari
   from the App Store.
2. In Settings, open Apps, Safari, then Extensions. Turn on Tampermonkey and
   allow it on all websites.
3. Open a script's install link in Safari, check it and confirm.

Installed scripts update themselves from `main`.

## Repository

| Path                         | What it holds                                                                                |
| ---------------------------- | -------------------------------------------------------------------------------------------- |
| `scripts/`                   | The userscripts, published as written. Installed copies update from here, so files stay put. |
| `templates/template.user.js` | The start of a new script.                                                                   |
| `site/src/`, `index.html`    | The website: React, React Router and shadcn/ui.                                              |
| `site/public/`               | The website's static files: screenshots, icon and Cloudflare's `_headers`.                   |
| `site/worker.ts`             | The Cloudflare Worker, set up in `cloudflare.config.ts`.                                     |
| `tools/`                     | What reads the scripts: Vite plugins, the version check and the README list.                 |
| `tests/scripts/`             | Each script, run in WebKit on an emulated iPhone.                                            |
| `tests/site/`                | The built website, in the same WebKit.                                                       |
| `tests/unit/`                | The metadata parser and the rules for where a script runs.                                   |
| `.github/`                   | Workflows, and the setup steps they share.                                                   |
| `AGENTS.md`, `SKILLS.md`     | Rules and step-by-step guides for coding agents, which also suit people.                     |

## Development

Requires Node.js 26 (`.nvmrc`) and pnpm (the version in `package.json`).

```sh
pnpm install
pnpm run dev           # the website at http://localhost:5173/userscripts/
pnpm run check         # everything CI checks, except the WebKit tests
pnpm run test:scripts  # the userscripts in WebKit
pnpm run test:site     # the built website in WebKit
pnpm run format        # Prettier
pnpm run readme        # the script list above, from the metadata blocks
pnpm run preview       # the built Worker, running locally
```

The WebKit tests need `pnpm exec playwright install --with-deps webkit` once.
They are not Tampermonkey on a real iPhone, so try a script there before
publishing it. On musl Linux such as Alpine, Cloudflare's `workerd` can't
start: develop with `pnpm run dev`, and leave `preview` and `test:site` to CI.

To add or change a script, follow [SKILLS.md](SKILLS.md).

## Website

<https://vash-fiery.github.io/userscripts/>

The site is built from the scripts themselves: their metadata blocks, their
screenshots and their git history. It is a React app built with
Tailwind CSS and [shadcn/ui](https://ui.shadcn.com/): a small card for each
script with its change as a diff, and a page for each with its metadata,
versions and source. Every page is written out as finished HTML, so it can be
read before the app loads.

One build serves two hosts, under the same `/userscripts/` path:

| Host                   | Deployed by                                 | Role                                                                      |
| ---------------------- | ------------------------------------------- | ------------------------------------------------------------------------- |
| **GitHub Pages**       | The CI workflow, once every check passes    | The website.                                                              |
| **Cloudflare Workers** | Workers Builds, Cloudflare's Git connection | A copy, with security headers, that points search engines at the website. |

Workers Builds runs `npm run build` and `npx cf deploy --prebuilt`, set in the
Worker's **Settings → Build** in the Cloudflare dashboard, for every push to
`main`. Other branches get a preview, linked in a comment on their pull request.
Pushes that only change Markdown are skipped (**Build watch paths** there).

Cloudflare serves the files without running the Worker, which only answers the
rest: it sends the bare domain and old links on to `/userscripts/`, and unknown
pages to the not-found page. To deploy by hand, run `pnpm exec cf auth login`,
then `pnpm run deploy`.

GitHub Pages needs **Settings → Pages → Source** set to **GitHub Actions**.

## Workflows

| Workflow           | When                          | What it does                                                                                                                                                 |
| ------------------ | ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| CI                 | pull requests, `main`         | Fixes formatting on the pull request, checks and builds everything, and tests in WebKit what the change can affect. On `main`, then deploys to GitHub Pages. |
| CodeQL             | pull requests, `main`, weekly | Security analysis of the code and the workflows.                                                                                                             |
| PR triage          | pull requests                 | Labels by title, files and branch, assigns someone, and removes Claude Code footers.                                                                         |
| Update PRs         | `main`                        | Merges `main` into open pull requests, which starts their checks. Skips when `main` or the pull request only changed Markdown.                               |
| Claude Code Review | pull requests                 | Comments on real problems as `claude[bot]`, and says nothing when there are none. Skips drafts and merges of `main`.                                         |
| Claude Code        | `@claude` mentions            | Works on the issue or pull request when a person asks, as `claude[bot]`.                                                                                     |
| Auto-fix           | CI or a review finishes       | Has Claude fix failed checks, review comments and conflicts with `main`, and pushes to the pull request. Skips drafts.                                       |

- **Labels** come from the title's first verb or conventional prefix ("Fix…",
  `feat:`), and from `.github/labeler.yml`. They are only ever added, so labels
  set by hand stay.
- **Forks and Dependabot**: CI reports formatting there instead of fixing it,
  and triage skips them.
- **Auto-fix** only acts on Claude Code Review's comments, not on anyone else's:
  mention `@claude` for those. It stops after three attempts in a row, leaves
  forks, `.github/` and dependencies alone, and never merges. To retry, run it
  from the Actions tab with the pull request's branch.
- **Commits that a workflow pushes**: CI, Update PRs and Auto-fix push with the
  repository secret `FORMAT_TOKEN`, a fine-grained personal access token for
  this repository with read and write access to **Contents**. GitHub holds the
  checks on commits pushed with a workflow's own token until someone approves
  them. Without the secret, that token is used and only CI runs. When the
  token expires, these workflows fail until the secret is replaced.
- **Dependabot** checks npm packages and actions weekly, with minor and patch
  updates grouped. `tsc` is TypeScript 7 (`@typescript/native`), while the
  `typescript` package stays on 6 for `typescript-eslint`.

## License

The repository is licensed under [GPL-3.0](LICENSE). Each script's `@license`
line states its own license.
