# Skills

Step-by-step guides for common tasks in this repository. The rules that
apply to every change are in [AGENTS.md](AGENTS.md).

| Task                                              | Use it when                                |
| ------------------------------------------------- | ------------------------------------------ |
| [Add a userscript](#add-a-userscript)             | A new file goes into `scripts/`            |
| [Change a userscript](#change-a-userscript)       | Anything in a published script changes     |
| [Test a userscript](#test-a-userscript)           | A script, its spec or the harness changed  |
| [Change the website](#change-the-website)         | Anything in `site/` or `tools/`            |
| [Add script screenshots](#add-script-screenshots) | A script's page on the site needs pictures |
| [Change a workflow](#change-a-workflow)           | Anything in `.github/workflows/` changes   |
| [Open a pull request](#open-a-pull-request)       | The work is ready for review               |

## Add a userscript

1. Copy the template, with a lowercase, hyphenated name. It can't change once
   published.

   ```sh
   cp templates/template.user.js scripts/my-script.user.js
   ```

2. Fill in the metadata block. Point `@downloadURL` and `@updateURL` at the
   new file name, and keep `@match` as narrow as the script allows.
3. Keep `@grant none` unless the script needs `GM_*` functions, and then list
   only the ones it calls. Give `@require` and `@resource` URLs an exact
   version, and add the globals a library defines to `eslint.config.js`, or
   lint fails.
4. Write the script for Safari on iPhone: nothing that works only on hover or
   from the keyboard, tap targets of at least 44 by 44 pixels, and inputs with
   a `font-size` of at least 16px, or Safari zooms in on focus.
5. Add `tests/scripts/my-script.spec.ts` and
   [test it](#test-a-userscript).
6. Run `pnpm run readme` to list it in the README. The website picks the
   script up by itself.

## Change a userscript

1. Read the whole script, metadata block included, before editing.
2. Make the change, and add or remove `@grant` lines to match the `GM_*`
   functions the script now calls.
3. Bump `@version`, or installed copies won't update. Leave the file name,
   `@name`, `@namespace`, `@downloadURL` and `@updateURL` alone.
   `pnpm run check:scripts` checks both against `origin/main`.
4. If the script reads stored settings, keep the old keys and values working.
5. Update the script's spec and [test it](#test-a-userscript).
6. Run `pnpm run readme` if `@name` or `@description` changed.

## Test a userscript

1. Install WebKit once: `pnpm exec playwright install --with-deps webkit`.
2. In the spec, use the helpers in `tests/scripts/harness.ts`:
   - `serve()` answers page requests from fixtures and blocks everything else;
   - `installUserscript()` loads the script as Tampermonkey would;
   - `scriptsRun()` lists the scripts that ran on the page;
   - `runMenuCommand()` runs a Tampermonkey menu command.
3. Cover a page the script should run on and one it should leave alone.
4. Run one script's spec, then all of them:

   ```sh
   pnpm exec playwright test --project=scripts my-script
   pnpm run test:scripts
   ```

5. The harness runs scripts in the page's own context, not in Tampermonkey's
   sandbox. Say in the pull request what still needs a check on a real iPhone.

## Change the website

1. Run `pnpm run dev` and open <http://localhost:5173/userscripts/>.
2. Build from the shadcn/ui components in `site/src/components/ui/` and the
   theme tokens in `site/src/index.css`. Add a missing component with
   `pnpm dlx shadcn add <name>`.
3. The home page is a card for each script, and a script's page shows the rest
   (`site/src/pages/`). Something new is usually a card in
   `site/src/components/`, or a row in one. A new page goes in
   `site/src/lib/page.ts` and `site/src/app.tsx`. A script's icon and its
   two-line diff are in `site/src/demos.tsx`.
4. To show more about a script, change `tools/scripts.ts` and the type in
   `site/src/lib/userscript.ts` together.
5. Check it at iPhone width first: that is where the scripts get installed.
   Keep it compact: text is 14 pixels, code 12 and badges 11, with no other sizes, and
   parts are as small as the ones in `AGENTS.md`.
6. Run `pnpm run check`, then `pnpm run test:site`. It fails on console errors,
   accessibility problems and pages wider than the screen.

## Add script screenshots

1. Put the images in `site/public/screenshots/<name>/`, where `<name>` is the
   script's file name without `.user.js`.
2. Name them in the order to show them. The file name is the caption:
   `01-settings-menu.webp` shows as "Settings menu". The first one is also the
   script's picture in link previews. The site shows them as thumbnails.
   For another picture in link previews, add `card.webp`.
3. Prefer WebP: it is about half the size of PNG here.
4. Check the script's page at `/script/<name>` with `pnpm run dev`.

## Change a workflow

1. Start a job that needs the project with `actions/checkout` and
   `./.github/actions/setup`.
2. Give every job a `timeout-minutes`, and only the `permissions` it needs.
3. Pin an action from outside GitHub to a commit when its job gets a secret or
   can write, with its version in a comment. Dependabot updates both.
4. Fork and Dependabot pull requests get a read-only token and no Actions
   secrets, so skip them in a job that writes.
5. GitHub holds the checks on a commit pushed with the workflow's own token
   until someone approves them. Push with
   `secrets.FORMAT_TOKEN || github.token`, and start `ci.yml` on the branch
   only when the secret is missing, as `push-fixes`, Update PRs and Auto-fix
   do. Such a push starts every pull request workflow, so make sure it can't
   go in circles. Use the token for nothing but the push, and never in a job
   that runs the branch's code. Don't use `[skip ci]`: squash merging copies
   commit messages, so it would also skip the deploy from `main`.
6. Claude Code Review doesn't run on a pull request that changes
   `claude-code-review.yml`, so check that change on the next one.
7. `auto-fix.yml` runs from `main`, so a change to it only takes effect once
   merged. Keep its jobs apart: the one with the Claude token can't push or run
   commands, and no job may run the branch's code.
8. Update the README's Workflows section.

## Open a pull request

1. Run `git fetch origin main` and `pnpm run format`, then `pnpm run check`.
2. Run `pnpm run test:scripts` too if a script, its spec or the harness
   changed, and `pnpm run test:site` if the website did.
3. Start the title with a verb ("Fix…", "Add…", "Remove…", "Document…") and
   fill in `.github/pull_request_template.md`.
4. Fetch and merge the branch before pushing to it again: workflows commit to
   open pull requests.
