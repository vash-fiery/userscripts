# Skills

Step-by-step guides for common tasks in this repository. The rules that
apply to every change are in [AGENTS.md](AGENTS.md).

| Task                                              | Use it when                                |
| ------------------------------------------------- | ------------------------------------------ |
| [Add a userscript](#add-a-userscript)             | A new file goes into `scripts/`            |
| [Change a userscript](#change-a-userscript)       | Anything in a published script changes     |
| [Test a userscript](#test-a-userscript)           | A script, its spec or the harness changed  |
| [Change the website](#change-the-website)         | Anything in `src/`, `public/` or `tools/`  |
| [Add script screenshots](#add-script-screenshots) | A script's page on the site needs pictures |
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
   only the ones it calls. Pin `@require` and `@resource` URLs to an exact
   version.
4. Write the script for Safari on iPhone: nothing that works only on hover or
   from the keyboard, tap targets of at least 44 by 44 pixels, and inputs with
   a `font-size` of at least 16px, or Safari zooms in on focus.
5. Add `tests/userscripts/my-script.spec.ts` and
   [test it](#test-a-userscript).
6. Add a row to the Scripts table in the README. The website picks the script
   up from its metadata block.

## Change a userscript

1. Read the whole script, metadata block included, before editing.
2. Make the change, and add or remove `@grant` lines to match the `GM_*`
   functions the script now calls.
3. Bump `@version`, or installed copies won't update. Leave the file name,
   `@name`, `@namespace`, `@downloadURL` and `@updateURL` alone.
4. If the script reads stored settings, keep the old keys and values working.
5. Update the script's spec and [test it](#test-a-userscript).
6. Update the README's Scripts table if the description no longer fits.

## Test a userscript

1. Install WebKit once: `npx playwright install --with-deps webkit`.
2. In the spec, use the helpers in `tests/userscripts/harness.ts`:
   - `serve()` answers page requests from fixtures and blocks everything else;
   - `installUserscript()` loads the script as Tampermonkey would;
   - `scriptsRun()` lists the scripts that ran on the page;
   - `runMenuCommand()` runs a Tampermonkey menu command.
3. Cover a page the script should run on and one it should leave alone.
4. Run one script's spec, then all of them:

   ```sh
   npx playwright test my-script
   npm run test:scripts
   ```

5. The harness runs scripts in the page's own context, not in Tampermonkey's
   sandbox. Say in the pull request what still needs a check on a real iPhone.

## Change the website

1. Run `npm run dev` and open <http://localhost:5173>.
2. Use the theme tokens in `src/index.css` and the components in
   `src/components/ui/` before adding new ones.
3. Write links from the site root through `<Link>` or `withBase()`.
4. To show more of a script's metadata, change `tools/userscripts.ts` and the
   type in `src/lib/userscript.ts` together.
5. Check it at iPhone width: that is where the scripts get installed.
6. Run both builds, for Cloudflare Workers and for GitHub Pages:

   ```sh
   npm run check
   npm run build:pages
   ```

## Add script screenshots

1. Put the images in `public/screenshots/<name>/`, where `<name>` is the
   script's file name without `.user.js`.
2. Name them in the order to show them. The file name is the caption:
   `01-settings-menu.png` shows as "Settings menu".
3. Check the script's page at `/script/<name>` with `npm run dev`.

## Open a pull request

1. Run `npm run format`, then `npm run check`.
2. If `scripts/`, `tests/` or `playwright.config.ts` changed, run
   `npm run test:scripts` too.
3. Start the title with a verb ("Fix…", "Add…", "Remove…") and fill in
   `.github/pull_request_template.md`.
4. Fetch and merge the branch before pushing to it again: workflows commit to
   open pull requests.
