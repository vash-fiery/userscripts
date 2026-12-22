// ==UserScript==
// @name        Greasy Fork — shadcn/ui Dark
// @namespace   https://vashfx.org/userscripts
// @version     1.1.6
// @description A beveled, mobile-first dark theme for Greasy Fork built on shadcn/ui's zinc dark tokens and Tailwind's spacing, radius and type scale.
// @author      Vash Fiery (VashFX)
// @match       https://greasyfork.org/*
// @icon        https://favicone.com/greasyfork.org
// @run-at      document-start
// @grant       none
// @license     MIT
// @homepageURL https://github.com/vash-fiery/userscripts
// @supportURL  https://github.com/vash-fiery/userscripts/issues
// @downloadURL https://raw.githubusercontent.com/vash-fiery/userscripts/main/scripts/greasyfork-shadcn-dark.user.js
// @updateURL   https://raw.githubusercontent.com/vash-fiery/userscripts/main/scripts/greasyfork-shadcn-dark.user.js
// ==/UserScript==

const STORAGE_KEY = 'gf-shadcn-dark:enabled';
const STYLE_ID = 'gf-shadcn-dark';

/*
 * shadcn/ui ships as React components + Tailwind utilities, which can't be
 * dropped into a server-rendered page you don't own (and Tailwind's
 * preflight would wreck the site's existing layout). So this script ports
 * the parts that make shadcn look like shadcn — its CSS-variable token
 * system (zinc / dark), the Tailwind scales (spacing, radius, text, ring,
 * shadow) and its component recipes (Card, Button, Input, Badge, Tabs) —
 * and maps them onto Greasy Fork's existing markup.
 */
const css = String.raw`
/* ---------- shadcn/ui tokens (zinc, .dark) ---------- */
:root {
  color-scheme: dark;
  --background: 240 10% 3.9%;          /* zinc-950  #09090b */
  --foreground: 0 0% 98%;              /* zinc-50   #fafafa */
  --card: 240 6% 6.5%;                 /* a touch above background */
  --card-foreground: 0 0% 98%;
  --popover: 240 10% 3.9%;
  --popover-foreground: 0 0% 98%;
  --primary: 0 0% 98%;
  --primary-foreground: 240 5.9% 10%;
  --secondary: 240 3.7% 15.9%;         /* zinc-800  #27272a */
  --secondary-foreground: 0 0% 98%;
  --muted: 240 3.7% 15.9%;
  --muted-foreground: 240 5% 64.9%;    /* zinc-400  #a1a1aa */
  --accent: 240 3.7% 15.9%;
  --accent-foreground: 0 0% 98%;
  --destructive: 0 62.8% 30.6%;
  --destructive-foreground: 0 0% 98%;
  --border: 240 3.7% 15.9%;
  --input: 240 3.7% 15.9%;
  --ring: 240 4.9% 83.9%;              /* zinc-300 */
  --radius: 0.5rem;                    /* rounded-lg */
  --brand: 0 72% 51%;                  /* red-600-ish nod to Greasy Fork */
  --success: 142 71% 45%;              /* green-500 */
  --warning: 45 93% 47%;               /* yellow-500 */
  --font-sans: "Inter", "Geist", ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif, "Segoe UI Emoji";
  --font-mono: "Geist Mono", "JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  --shadow-sm: 0 1px 2px 0 rgb(0 0 0 / 0.4);
  --shadow-lg: 0 10px 15px -3px rgb(0 0 0 / 0.5), 0 4px 6px -4px rgb(0 0 0 / 0.5);

  /* ---------- remap Greasy Fork's own variables ---------- */
  --overall-background-color: hsl(var(--background));
  --overall-text-color: hsl(var(--foreground));
  --link-color: hsl(var(--foreground));
  --link-visited-color: hsl(var(--muted-foreground));
  --texty-link-visited-color: hsl(var(--muted-foreground));
  --content-background-color: hsl(var(--card));
  --content-border-color: hsl(var(--border));
  --content-box-shadow-color: transparent;
  --content-separator-color: hsl(var(--border));
  --tab-active-background-color: hsl(var(--muted));
  --tab-active-box-shadow-color: transparent;
  --tab-active-top-border-color: transparent;
  --inactive-item-background-color: hsl(240 5% 8%);
  --code-background-color: hsl(var(--muted));
  --user-content-background-color-gradient-1: transparent;
  --user-content-background-color-gradient-2: transparent;
  --user-content-border-left-color: hsl(var(--border));
  --list-option-background-color-gradient-1: hsl(var(--muted));
  --list-option-background-color-gradient-2: hsl(var(--muted));
  --list-option-hover-background-color-gradient-1: hsl(var(--accent) / 0.6);
  --list-option-hover-background-color-gradient-2: hsl(var(--accent) / 0.6);
  --list-option-hover-box-shadow-top: transparent;
  --list-option-hover-box-shadow-bottom: transparent;
  --notice-background-color: hsl(217 33% 12%);
  --notice-border-color: hsl(217 91% 60%);
  --notice-text-color: hsl(var(--foreground));
  --alert-background-color: hsl(45 60% 9%);
  --alert-border-color: hsl(var(--warning));
  --alert-text-color: hsl(var(--foreground));
  --preview-result-background-color: hsl(var(--muted));
  --chart-background-color: hsl(var(--muted));
  --chart-border-color: hsl(var(--border));
  --highlight-background-color: hsl(45 93% 47% / 0.25);
  --rating-icon-good-border-color: hsl(142 71% 45% / 0.35);
  --rating-icon-good-background-color: hsl(142 71% 45% / 0.12);
  --rating-icon-good-color: hsl(142 69% 58%);
  --rating-icon-ok-border-color: hsl(45 93% 47% / 0.35);
  --rating-icon-ok-background-color: hsl(45 93% 47% / 0.12);
  --rating-icon-ok-color: hsl(48 96% 60%);
  --rating-icon-bad-border-color: hsl(0 84% 60% / 0.35);
  --rating-icon-bad-background-color: hsl(0 84% 60% / 0.12);
  --rating-icon-bad-color: hsl(0 91% 71%);
  --expander-color: hsl(var(--foreground));
  --expander-background-color: hsl(var(--muted));
  --pagination-background-color: transparent;
  --pagination-hover-background-color: hsl(var(--accent));
  --diff-del-background: hsl(0 63% 31% / 0.25);
  --diff-del-color: hsl(0 91% 71%);
  --diff-ins-background: hsl(142 71% 45% / 0.15);
  --diff-ins-color: hsl(142 69% 58%);
  --diff-del-strong-background: hsl(0 63% 31% / 0.5);
  --diff-ins-strong-background: hsl(142 71% 30% / 0.45);
  --diff-block-info: hsl(var(--muted-foreground));
  --field-with-errors: hsl(0 63% 31% / 0.3);
  --list-option-button-background-color: hsl(var(--background));
  --list-option-button-color: hsl(var(--foreground));
  --list-option-button-border-color: hsl(var(--input));
  --list-option-button-background-color-gradient-1: hsl(var(--accent));
  --list-option-button-background-color-gradient-2: hsl(var(--accent));
  --code-container-border-color: hsl(var(--border));
  --prettyprint-background-color: hsl(240 6% 5%);
  --prettyprint-color: hsl(var(--foreground));
  --sidebar-background: hsl(var(--card));
  --close-sidebar-background: hsl(var(--muted));
  --close-sidebar-border-bottom: hsl(var(--border));
  scrollbar-color: hsl(240 5% 26%) hsl(var(--background));
}

/* ---------- base (Tailwind preflight-lite, scoped to what GF needs) ---------- */
html {
  background: hsl(var(--background)); -webkit-text-size-adjust: 100%;
  scroll-padding-top: 7.5rem;          /* keeps linked comments clear of the sticky header */
}
body {
  font-family: var(--font-sans) !important;
  font-size: 0.9375rem; line-height: 1.6;
  background: hsl(var(--background)) !important;
  color: hsl(var(--foreground)) !important;
  -webkit-font-smoothing: antialiased; -moz-osx-font-smoothing: grayscale;
  font-feature-settings: "rlig" 1, "calt" 1, "cv11" 1;
}
select, input, textarea, button { font-family: var(--font-sans) !important; }
*, ::before, ::after { border-color: hsl(var(--border)); }
::selection { background: hsl(var(--foreground) / 0.18); }
h1, h2, h3, h4 { letter-spacing: -0.025em; font-weight: 600; color: hsl(var(--foreground)); }
hr { border: 0; border-top: 1px solid hsl(var(--border)); }

a { color: hsl(var(--foreground)); text-decoration-color: hsl(var(--muted-foreground) / 0.5); text-underline-offset: 4px; transition: color .15s, text-decoration-color .15s; }
a:hover { text-decoration-color: hsl(var(--foreground)); }
a:visited { color: hsl(var(--foreground) / 0.8); }
:focus-visible { outline: 2px solid hsl(var(--ring)) !important; outline-offset: 2px !important; border-radius: calc(var(--radius) - 4px); }

::-webkit-scrollbar { width: 10px; height: 10px; }
::-webkit-scrollbar-track { background: transparent; }
::-webkit-scrollbar-thumb { background: hsl(240 5% 26%); border-radius: 9999px; border: 2px solid hsl(var(--background)); }
::-webkit-scrollbar-thumb:hover { background: hsl(240 5% 34%); }

/* ---------- header / nav (sticky, blurred — shadcn site header) ---------- */
#main-header {
  background: hsl(var(--background) / 0.8) !important; background-image: none !important;
  -webkit-backdrop-filter: saturate(180%) blur(12px); backdrop-filter: saturate(180%) blur(12px);
  border-bottom: 1px solid hsl(var(--border));
  box-shadow: none !important;
  position: sticky; top: 0; z-index: 50;
}
#main-header, #main-header a, #main-header a:visited, #main-header a:active { color: hsl(var(--foreground)) !important; }
#site-name-text h1 { font-weight: 700; letter-spacing: -0.04em; }
#site-name-text h1 a { text-decoration: none; }
#site-name img { filter: drop-shadow(0 0 12px hsl(var(--brand) / 0.35)); }
#site-nav > nav > li > a, #nav-user-info a {
  color: hsl(var(--muted-foreground)) !important; text-decoration: none;
  font-size: 0.875rem; font-weight: 500;
  padding: 0.375rem 0.625rem; border-radius: calc(var(--radius) - 2px);
  transition: background-color .15s, color .15s;
}
#site-nav > nav > li > a:hover, #nav-user-info a:hover { color: hsl(var(--foreground)) !important; background: hsl(var(--accent)); }
#site-nav > nav > li + li { margin-left: 0.125rem; }
nav nav, #mobile-nav nav {
  background: hsl(var(--popover)) !important;
  border: 1px solid hsl(var(--border)); border-radius: var(--radius) !important;
  box-shadow: var(--shadow-lg); padding: 0.25rem !important;
}
nav nav li a, #mobile-nav nav li > a {
  border-radius: calc(var(--radius) - 2px); font-size: 0.875rem;
  color: hsl(var(--foreground)) !important; text-decoration: none;
}
nav nav li a:hover, #mobile-nav nav li > a:hover { background: hsl(var(--accent)); }
#mobile-nav nav { font-size: 1.125rem; top: calc(100% + 8px); }
.mobile-nav-opener { color: hsl(var(--foreground)); }
.notification-widget { background: hsl(var(--brand)) !important; color: #fff !important; font-size: 0.7rem; font-weight: 600; }

/* ---------- cards (shadcn <Card>) ---------- */
.script-list, .user-list, .text-content, .discussion-list, .notification-list,
#script-info, .list-option-group ul, .comment, .modal__container,
#home-script-nav, figure, .multiform-page {
  background: hsl(var(--card)) !important;
  border: 1px solid hsl(var(--border)) !important;
  border-radius: calc(var(--radius) + 4px) !important;   /* rounded-xl */
  box-shadow: var(--shadow-sm) !important;
}
.script-list, .discussion-list { overflow: hidden; }
#home-script-nav { padding: 1.5rem; }
figure { padding: 0.5rem; }

/* script list rows */
.script-list li:not(.ad-entry) { border-bottom: 1px solid hsl(var(--border)) !important; padding: 1rem 1.25rem !important; transition: background-color .15s; }
.script-list li:not(.ad-entry):last-child { border-bottom: 0 !important; }
.script-list li:not(.ad-entry):hover { background: hsl(var(--accent) / 0.45); }
.script-list h2 { font-size: 1rem !important; font-weight: 600; letter-spacing: -0.01em; }
.script-list h2 > a { text-decoration: none; }
.script-list h2 > a:hover { text-decoration: underline; }
.script-list .description { color: hsl(var(--muted-foreground)); font-size: 0.875rem !important; margin: 0.25rem 0 0.75rem !important; }
.script-list dl, .inline-script-stats { font-size: 0.75rem; color: hsl(var(--muted-foreground)); }
.inline-script-stats dt { color: hsl(var(--muted-foreground) / 0.8); font-weight: 500; }
.inline-script-stats dd { color: hsl(var(--foreground) / 0.9); }

/* discussions */
.discussion-list-item, .notification-list-item { border-top: 1px solid hsl(var(--border)) !important; }
a.discussion-title { font-weight: 500; }
.discussion-snippet, .discussion-meta, .comment-meta { color: hsl(var(--muted-foreground)); }
.discussion-list-logged-in .discussion-read, .notification-read { background: hsl(240 5% 7%) !important; opacity: 0.75; }
.comment { padding: 1rem 1.25rem; }

/* script page */
#script-info { padding: 0 1.5rem 1.5rem !important; }
#script-info header h2 { font-size: 1.875rem !important; font-weight: 700; letter-spacing: -0.035em; line-height: 1.2; }
#script-description { color: hsl(var(--muted-foreground)); font-size: 1rem; }
#script-stats, #script-content dl { font-size: 0.875rem; }
#script-content dt { color: hsl(var(--muted-foreground)); }

/* ---------- tabs (shadcn <Tabs> as underline variant) ---------- */
.tabs { gap: 0.25rem; border-bottom: 1px solid hsl(var(--border)); padding: 0.5rem 1.5rem 0 !important; margin: 0 -1.5rem 1rem !important; top: 0 !important; }
.tabs > * > * { padding: 0.5rem 0.75rem !important; font-size: 0.875rem; font-weight: 500; }
.tabs a { color: hsl(var(--muted-foreground)) !important; border-radius: calc(var(--radius) - 2px) calc(var(--radius) - 2px) 0 0; }
.tabs > :not(.current) a { margin-top: 0 !important; }
.tabs > :not(.current) a:hover, .tabs > :not(.current) a:focus { background: hsl(var(--accent) / 0.6) !important; color: hsl(var(--foreground)) !important; box-shadow: none !important; }
.tabs .current {
  background: transparent !important; box-shadow: inset 0 -2px 0 hsl(var(--foreground)) !important;
  border-top: 0 !important; color: hsl(var(--foreground)); font-weight: 600;
}

/* ---------- sidebar filters (shadcn nav list) ---------- */
.list-option-group ul { padding: 0.25rem !important; overflow: hidden; }
.list-option-group a { border-radius: calc(var(--radius) - 2px); padding: 0.375rem 0.75rem !important; color: hsl(var(--muted-foreground)); text-decoration: none; font-size: 0.875rem; }
.list-option-group a:hover, .list-option-group a:focus { color: hsl(var(--foreground)); box-shadow: none !important; }
.list-option-group .list-current {
  border-left: 0 !important; margin: 0 !important; border-radius: calc(var(--radius) - 2px);
  padding: 0.375rem 0.75rem !important; color: hsl(var(--foreground)); font-weight: 600;
  box-shadow: inset 2px 0 0 hsl(var(--brand));
}
.sidebar { background: transparent !important; }
@media screen and (max-width: 800px) {
  .sidebar { background: hsl(var(--popover)) !important; border: 1px solid hsl(var(--border)) !important; border-radius: calc(var(--radius) + 4px) !important; box-shadow: var(--shadow-lg) !important; z-index: 40; }
}
.close-sidebar { border-radius: calc(var(--radius) + 4px) calc(var(--radius) + 4px) 0 0; }
.open-sidebar { border-color: hsl(var(--border)) !important; color: hsl(var(--foreground)); }

/* ---------- buttons (shadcn <Button>) ---------- */
input[type=submit], input[type=button], input[type=reset], button:not(.modal__close):not(.discussion-subscription-links button),
.list-option-button, .modal__btn, form.new_user input[type=submit] {
  -webkit-appearance: none; appearance: none;
  display: inline-flex; align-items: center; justify-content: center; gap: .5rem;
  height: 2.25rem; padding: 0 1rem; cursor: pointer;
  font-size: 0.875rem; font-weight: 500; line-height: 1; white-space: nowrap;
  border-radius: calc(var(--radius) - 2px) !important;
  border: 1px solid hsl(var(--input)) !important;
  background: hsl(var(--background)) !important; background-image: none !important;
  color: hsl(var(--foreground)) !important; text-shadow: none !important;
  box-shadow: var(--shadow-sm) !important; transform: none !important;
  transition: background-color .15s, color .15s, opacity .15s;
}
input[type=submit]:hover, input[type=button]:hover, button:not(.modal__close):not(.discussion-subscription-links button):hover,
.list-option-button:hover, .modal__btn:hover { background: hsl(var(--accent)) !important; }
/* primary (the long .modal__accept selector outranks the button rules above) */
form.new_user input[type=submit], .modal__footer .modal__btn.modal__accept, .post-reply input[type=submit],
.edit-comment-form input[type=submit], form input[type=submit][name=commit] {
  background: hsl(var(--primary)) !important; color: hsl(var(--primary-foreground)) !important; border-color: transparent !important;
}
form.new_user input[type=submit]:hover, .modal__footer .modal__btn.modal__accept:hover, .post-reply input[type=submit]:hover,
form input[type=submit][name=commit]:hover { background: hsl(var(--primary) / 0.9) !important; }
.list-option-button { display: flex; height: auto; padding: 0.5rem 1rem; text-decoration: none; }
.discussion-subscription-links button { color: hsl(var(--foreground)) !important; text-underline-offset: 4px; }

/* install button: shadcn primary + secondary as a button group */
#install-area { display: flex; flex-wrap: wrap; gap: 0; margin: 1.25rem 0 1rem !important; }
.install-link, .install-link:visited, .install-link:active, .install-link:hover {
  display: inline-flex !important; align-items: center; height: 2.5rem; padding: 0 1.25rem !important;
  background: hsl(var(--primary)) !important; color: hsl(var(--primary-foreground)) !important;
  font-weight: 600; font-size: 0.9rem; text-decoration: none !important;
  border-radius: calc(var(--radius) - 2px) 0 0 calc(var(--radius) - 2px) !important;
  box-shadow: var(--shadow-sm) !important; transition: background-color .15s !important;
}
.install-link:hover, .install-link:focus { background: hsl(var(--primary) / 0.88) !important; }
.install-help-link, .install-help-link:visited, .install-help-link:active, .install-help-link:hover {
  display: inline-flex !important; align-items: center; height: 2.5rem; padding: 0 0.9rem !important;
  background: hsl(var(--secondary)) !important; color: hsl(var(--secondary-foreground)) !important;
  border-left: 1px solid hsl(var(--primary-foreground) / 0.25);
  border-radius: 0 calc(var(--radius) - 2px) calc(var(--radius) - 2px) 0 !important;
  text-decoration: none !important; font-weight: 600; box-shadow: var(--shadow-sm) !important;
}
.install-help-link:hover { background: hsl(240 3.7% 22%) !important; }

/* ---------- inputs (shadcn <Input> / <Select> / <Textarea>) ---------- */
input[type=text], input[type=email], input[type=password], input[type=search], input[type=url],
input[type=number], input:not([type]), select, textarea,
form.new_user input[type=text], form.new_user input[type=email], form.new_user input[type=password] {
  background: transparent !important; color: hsl(var(--foreground)) !important;
  border: 1px solid hsl(var(--input)) !important;
  border-radius: calc(var(--radius) - 2px) !important;
  min-height: 2.25rem; padding: 0.375rem 0.75rem; font-size: 0.875rem;
  box-shadow: var(--shadow-sm); outline: none;
  transition: border-color .15s, box-shadow .15s;
}
select { background-color: hsl(var(--background)) !important; padding-right: 2rem; -webkit-appearance: none; appearance: none;
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='%23a1a1aa' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E") !important;
  background-repeat: no-repeat !important; background-position: right 0.5rem center !important; }
select option { background: hsl(var(--popover)); color: hsl(var(--foreground)); }
textarea { min-height: 5rem; line-height: 1.5; }
input::placeholder, textarea::placeholder { color: hsl(var(--muted-foreground)); }
input:focus, select:focus, textarea:focus { border-color: hsl(var(--ring)) !important; box-shadow: 0 0 0 3px hsl(var(--ring) / 0.15) !important; outline: none !important; }
input[type=checkbox], input[type=radio] { accent-color: hsl(var(--foreground)); width: 1rem; height: 1rem; }
.sidebar-search input[type=submit], .home-search input[type=submit],
#nav-user-info input[type=submit], .language-selector-submit {
  background: transparent !important; border-color: transparent !important; box-shadow: none !important; height: auto; padding: 0 .5rem;
}
#nav-user-info select, #nav-user-info input { font-size: 0.75rem !important; min-height: 1.75rem; padding-top: 0.125rem; padding-bottom: 0.125rem; }
.field_with_errors input, .field_with_errors textarea { border-color: hsl(0 84% 60%) !important; }

/* ---------- badges (shadcn <Badge>) ---------- */
.badge {
  align-items: center; top: 0 !important; vertical-align: middle;
  border-radius: 9999px !important; padding: 0.125rem 0.5rem !important; margin-left: 0.5rem;
  font-size: 0.6875rem !important; font-weight: 600; letter-spacing: 0.02em; line-height: 1.2;
  border: 1px solid transparent;
}
.badge:not(.badge-js):not(.badge-css), .showing-all-languages .badge-js, .showing-all-languages .badge-css { display: inline-flex; }
.badge-js { background: hsl(50 90% 50% / 0.15) !important; color: hsl(50 95% 62%) !important; border-color: hsl(50 90% 50% / 0.3); }
.badge-css { background: hsl(221 83% 53% / 0.15) !important; color: hsl(213 94% 68%) !important; border-color: hsl(221 83% 53% / 0.3); }
.badge-author { background: hsl(142 71% 45% / 0.15) !important; color: hsl(142 69% 58%) !important; border-color: hsl(142 71% 45% / 0.3); }
.badge-moderator { background: hsl(239 84% 67% / 0.15) !important; color: hsl(234 89% 74%) !important; border-color: hsl(239 84% 67% / 0.3); }
.badge-banned, .badge-deleted { background: hsl(0 84% 60% / 0.15) !important; color: hsl(0 91% 71%) !important; border-color: hsl(0 84% 60% / 0.3) !important; }

.good-rating-count, .ok-rating-count, .bad-rating-count { border-radius: 9999px !important; padding: 0 0.45rem !important; font-weight: 600; font-size: 0.75rem; }
.good-rating-count { color: hsl(142 69% 58%) !important; background: hsl(142 71% 45% / 0.12) !important; border-color: hsl(142 71% 45% / 0.3) !important; }
.ok-rating-count { color: hsl(48 96% 60%) !important; background: hsl(45 93% 47% / 0.12) !important; border-color: hsl(45 93% 47% / 0.3) !important; }
.bad-rating-count { color: hsl(0 91% 71%) !important; background: hsl(0 84% 60% / 0.12) !important; border-color: hsl(0 84% 60% / 0.3) !important; }
.rating-icon { border-width: 1px !important; border-radius: 9999px !important; font-size: 0.6875rem !important; font-weight: 700; letter-spacing: 0.04em; }

/* ---------- alerts (shadcn <Alert>) ---------- */
.notice, .validation-errors, .alert {
  border: 1px solid hsl(var(--border)) !important; border-left-width: 1px !important;
  border-radius: var(--radius) !important; padding: 0.75rem 1rem !important; font-style: normal !important;
  font-size: 0.875rem;
}
.notice, .validation-errors { border-color: hsl(217 91% 60% / 0.35) !important; }
.alert { border-color: hsl(45 93% 47% / 0.35) !important; }
.validation-errors { border-color: hsl(0 84% 60% / 0.4) !important; background: hsl(0 63% 31% / 0.15) !important; }

/* ---------- user content / markdown ---------- */
.user-content { border-left: 0 !important; background: none !important; padding: 0 !important; line-height: 1.7; }
#additional-info { padding: 1.25rem 1.5rem !important; margin: 0 -1.5rem !important; border-top: 1px solid hsl(var(--border)); }
.user-content blockquote { border-left: 2px solid hsl(var(--border)) !important; color: hsl(var(--muted-foreground)); padding-left: 1rem !important; font-style: italic; }
.user-content img { border-radius: var(--radius); }
.user-content table, .text-content table, table.log-table { border-collapse: collapse; width: 100%; font-size: 0.875rem; }
th, td { border-bottom: 1px solid hsl(var(--border)); padding: 0.5rem 0.75rem; text-align: left; }
th { color: hsl(var(--muted-foreground)); font-weight: 500; }
tr:hover td { background: hsl(var(--muted) / 0.4); }

/* ---------- code ---------- */
code, kbd, samp { font-family: var(--font-mono) !important; font-size: 0.85em; }
:not(pre) > code { background: hsl(var(--muted)) !important; color: hsl(var(--foreground)); padding: 0.15rem 0.35rem; border-radius: 0.3rem !important; }
pre {
  background: hsl(240 6% 5%) !important; color: hsl(var(--foreground));
  border: 1px solid hsl(var(--border)) !important; border-radius: var(--radius) !important;
  font-family: var(--font-mono) !important; font-size: 0.8125rem; line-height: 1.6; overflow: auto;
}
.code-container pre.prettyprint { border: 1px solid hsl(var(--border)) !important; padding: 0.75rem 0 !important; }
.prettyprint ol.linenums { color: hsl(240 5% 40%); margin: 0; padding-left: 5em; }
.prettyprint li.L0, .prettyprint li.L1, .prettyprint li.L2, .prettyprint li.L3, .prettyprint li.L4,
.prettyprint li.L5, .prettyprint li.L6, .prettyprint li.L7, .prettyprint li.L8, .prettyprint li.L9 { background: transparent !important; list-style-type: decimal; }
.prettyprint li:hover { background: hsl(var(--muted) / 0.45) !important; }
/* zinc-friendly syntax palette (Tailwind 300/400 hues) */
.prettyprint .pln { color: hsl(240 5% 84%) !important; }
.prettyprint .str, .prettyprint .atv { color: hsl(142 69% 64%) !important; }
.prettyprint .kwd, .prettyprint .tag { color: hsl(270 95% 80%) !important; }
.prettyprint .com { color: hsl(240 5% 50%) !important; font-style: italic; }
.prettyprint .typ, .prettyprint .atn, .prettyprint .var, .prettyprint .dec { color: hsl(199 89% 70%) !important; }
.prettyprint .lit { color: hsl(27 96% 68%) !important; }
.prettyprint .pun, .prettyprint .opn, .prettyprint .clo { color: hsl(240 5% 65%) !important; }
#ace-editor.ace-tm, #ace-editor.ace-tm .ace_scroller { background-color: hsl(240 6% 5%) !important; border-radius: var(--radius); border-color: hsl(var(--border)) !important; }
#ace-editor.ace-tm .ace_gutter { background: hsl(var(--card)) !important; color: hsl(240 5% 40%) !important; }
/* The site only has dark editor colours for phones in dark mode, so set them
   all: this theme is dark in light mode too. */
#ace-editor.ace-tm { color: hsl(240 5% 84%); }
#ace-editor.ace-tm .ace_cursor { color: hsl(var(--foreground)); }
#ace-editor.ace-tm .ace_gutter-active-line { background-color: hsl(var(--muted)); }
#ace-editor.ace-tm .ace_print-margin { background: hsl(var(--border)); }
#ace-editor.ace-tm .ace_indent-guide { opacity: 0.1; }
#ace-editor.ace-tm .ace_invisible { color: hsl(240 5% 40%); }
#ace-editor.ace-tm .ace_fold { background-color: hsl(217 91% 60%); }
#ace-editor.ace-tm .ace_marker-layer .ace_selection { background: hsl(217 60% 35% / 0.6); }
#ace-editor.ace-tm .ace_marker-layer .ace_active-line { background: hsl(var(--foreground) / 0.05); }
#ace-editor.ace-tm .ace_marker-layer .ace_bracket { border: 1px solid hsl(240 5% 40%); }
#ace-editor.ace-tm .ace_marker-layer .ace_selected-word { background: hsl(var(--muted)); border: 1px solid hsl(240 5% 34%); }
#ace-editor.ace-tm :is(.ace_storage, .ace_keyword, .ace_meta.ace_tag) { color: hsl(270 95% 80%); }
#ace-editor.ace-tm :is(.ace_constant, .ace_constant.ace_numeric, .ace_constant.ace_language, .ace_constant.ace_library, .ace_constant.ace_buildin) { color: hsl(27 96% 68%); }
#ace-editor.ace-tm :is(.ace_support.ace_function, .ace_support.ace_constant, .ace_support.ace_type, .ace_support.ace_class, .ace_variable, .ace_entity.ace_name.ace_function) { color: hsl(199 89% 70%); }
#ace-editor.ace-tm .ace_keyword.ace_operator { color: hsl(240 5% 65%); }
#ace-editor.ace-tm :is(.ace_string, .ace_string.ace_regex, .ace_string.ace_regexp) { color: hsl(142 69% 64%); }
#ace-editor.ace-tm :is(.ace_comment, .ace_comment.ace_doc, .ace_comment.ace_doc.ace_tag) { color: hsl(240 5% 58%); }
#ace-editor.ace-tm .ace_invalid { background-color: hsl(0 84% 60% / 0.15); color: hsl(0 91% 71%); }

/* diffs */
.diff ul { background: hsl(240 6% 5%) !important; border-radius: var(--radius); }
.diff del, .diff ins { text-decoration: none; }

/* ---------- pagination (shadcn <Pagination>) ---------- */
.pagination, .pagy { font-size: 0.875rem !important; display: flex !important; flex-wrap: wrap; gap: 0.25rem; align-items: center; justify-content: center; padding: 1rem 0 !important; }
.pagination > a, .pagination > em, .pagination > span, .pagy > a {
  display: inline-flex !important; align-items: center; justify-content: center;
  min-width: 2.25rem; height: 2.25rem; padding: 0 0.625rem !important; margin: 0 !important;
  border-radius: calc(var(--radius) - 2px) !important; text-decoration: none; font-weight: 500;
  color: hsl(var(--foreground)); border: 1px solid transparent;
}
.pagination > a[href]:hover, .pagy > a[href]:hover { background: hsl(var(--accent)) !important; }
:is(.pagination, .pagy) .current { border-color: hsl(var(--input)) !important; background: hsl(var(--background)) !important; box-shadow: var(--shadow-sm); }

/* ---------- modals (shadcn <Dialog>) ---------- */
.modal__overlay { background: rgb(0 0 0 / 0.8) !important; -webkit-backdrop-filter: blur(2px); backdrop-filter: blur(2px); }
::backdrop { background: rgb(0 0 0 / 0.8) !important; }
.modal__container, dialog { background: hsl(var(--background)) !important; color: hsl(var(--foreground)); border: 1px solid hsl(var(--border)) !important; border-radius: calc(var(--radius) + 4px) !important; box-shadow: var(--shadow-lg) !important; }
.modal__title { font-size: 1.125rem !important; font-weight: 600; color: hsl(var(--foreground)) !important; }
.modal__content { color: hsl(var(--muted-foreground)); font-size: 0.875rem; }
.modal__close { color: hsl(var(--muted-foreground)); opacity: .8; }
.modal__close:hover { opacity: 1; }
.modal__footer { display: flex; justify-content: flex-end; gap: 0.5rem; }

/* ---------- misc ---------- */
a.self-link, a.self-link:visited { color: hsl(var(--muted-foreground)) !important; opacity: .5; }
.external-login { border: 1px solid hsl(var(--input)) !important; border-radius: calc(var(--radius) - 2px) !important; padding: 0.5rem 0.75rem 0.5rem 2rem !important; background-position: 0.6rem center !important; background-color: hsl(var(--background)) !important; color: hsl(var(--foreground)) !important; }
.external-login:hover { background-color: hsl(var(--accent)) !important; }
.qr-code { border-radius: var(--radius); }
.highlight { background: hsl(45 93% 47% / 0.3) !important; color: inherit; border-radius: 2px; }
.lum-lightbox { background: rgb(0 0 0 / 0.85) !important; }
.change-script-set section, .multiform-page:not(:last-child), #home-script-nav { border-color: hsl(var(--border)) !important; }
dt[title] > span { border-bottom-color: hsl(var(--muted-foreground)) !important; }
.ethical-ads, .ad-content, .ad-entry { filter: grayscale(0.2) brightness(0.9); }
.ethical-ads .ea-content { background: hsl(var(--card)) !important; border: 1px solid hsl(var(--border)) !important; border-radius: var(--radius) !important; color: hsl(var(--muted-foreground)) !important; }
footer, #site-footer { color: hsl(var(--muted-foreground)); }

/* toggle chip */
#gf-shadcn-toggle {
  position: fixed; right: 1rem; bottom: 1rem; z-index: 2147483000;
  width: 2.5rem; height: 2.5rem; border-radius: 9999px;
  display: inline-flex; align-items: center; justify-content: center; padding: 0 !important;
  background: hsl(var(--card)) !important; color: hsl(var(--foreground)) !important;
  border: 1px solid hsl(var(--border)) !important; box-shadow: var(--shadow-lg) !important;
  opacity: 0.55; transition: opacity .15s;
}
#gf-shadcn-toggle:hover { opacity: 1; }
#gf-shadcn-toggle { border-radius: 9999px !important; }

/* =====================================================================
   BEVEL / 3D LAYER
   Light comes from above: a faint top highlight, a darker bottom edge,
   and a soft drop shadow. Fields are recessed; buttons press in.
   ===================================================================== */
:root {
  --icon-sliders: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='2' stroke-linecap='round'%3E%3Cpath d='M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0'/%3E%3Ccircle cx='16' cy='6' r='2'/%3E%3Ccircle cx='10' cy='12' r='2'/%3E%3Ccircle cx='18' cy='18' r='2'/%3E%3C/svg%3E");
  --bevel-hi: hsl(0 0% 100% / 0.07);      /* top edge highlight */
  --bevel-lo: hsl(0 0% 0% / 0.55);        /* bottom edge shade */
  --bevel-sheen: linear-gradient(180deg, hsl(0 0% 100% / 0.045) 0%, hsl(0 0% 100% / 0.012) 38%, hsl(0 0% 0% / 0.06) 100%);
  --bevel-raised:
    inset 0 1px 0 var(--bevel-hi),
    inset 0 -1px 0 var(--bevel-lo),
    0 1px 1px rgb(0 0 0 / 0.5),
    0 4px 10px -2px rgb(0 0 0 / 0.55);
  --bevel-raised-lg:
    inset 0 1px 0 var(--bevel-hi),
    inset 0 -1px 0 var(--bevel-lo),
    0 2px 2px rgb(0 0 0 / 0.45),
    0 12px 28px -6px rgb(0 0 0 / 0.7);
  --bevel-pressed:
    inset 0 2px 4px rgb(0 0 0 / 0.55),
    inset 0 -1px 0 hsl(0 0% 100% / 0.04);
  --bevel-recessed:
    inset 0 2px 3px rgb(0 0 0 / 0.5),
    inset 0 -1px 0 hsl(0 0% 100% / 0.05),
    0 1px 0 hsl(0 0% 100% / 0.03);
}

/* raised surfaces: cards, menus, dialogs */
.script-list, .user-list, .text-content, .discussion-list, .notification-list,
#script-info, .list-option-group ul, .comment, .modal__container, #home-script-nav,
figure, .multiform-page, nav nav, #mobile-nav nav {
  background: var(--bevel-sheen), hsl(var(--card)) !important;
  border-color: hsl(240 4% 18%) !important;
  border-top-color: hsl(240 4% 23%) !important;
  border-bottom-color: hsl(240 6% 9%) !important;
  box-shadow: var(--bevel-raised) !important;
}
.modal__container, nav nav, #mobile-nav nav { box-shadow: var(--bevel-raised-lg) !important; }

/* separators get an etched groove: dark line + light line under it */
.script-list li:not(.ad-entry), .discussion-list-item, .notification-list-item {
  border-bottom-color: hsl(240 6% 8%) !important;
  box-shadow: 0 1px 0 hsl(0 0% 100% / 0.035);
}
.discussion-list-item, .notification-list-item { border-top-color: hsl(240 6% 8%) !important; box-shadow: inset 0 1px 0 hsl(0 0% 100% / 0.035); }
.tabs { border-bottom-color: hsl(240 6% 8%) !important; box-shadow: 0 1px 0 hsl(0 0% 100% / 0.035); }
#additional-info { border-top-color: hsl(240 6% 8%) !important; box-shadow: inset 0 1px 0 hsl(0 0% 100% / 0.035); }

/* header sits on a ledge */
#main-header {
  background: linear-gradient(180deg, hsl(240 6% 9% / 0.92), hsl(240 10% 4% / 0.88)) !important;
  border-bottom-color: hsl(240 6% 8%) !important;
  box-shadow: inset 0 -1px 0 hsl(0 0% 100% / 0.04), 0 6px 16px -6px rgb(0 0 0 / 0.7) !important;
}

/* active filter / current tab: pressed-in pill */
.list-option-group .list-current {
  background: hsl(240 5% 10%) !important;
  box-shadow: inset 2px 0 0 hsl(var(--brand)), var(--bevel-pressed) !important;
}
.tabs .current {
  box-shadow: inset 0 -2px 0 hsl(var(--foreground)), inset 0 1px 0 hsl(0 0% 100% / 0.05) !important;
  background: linear-gradient(180deg, hsl(0 0% 100% / 0.05), transparent) !important;
}

/* buttons: raised, press down on tap */
input[type=submit], input[type=button], input[type=reset], button:not(.modal__close):not(.discussion-subscription-links button),
.list-option-button, .modal__btn, .external-login, .mobile-nav-opener, .open-sidebar, .close-sidebar, #gf-shadcn-toggle {
  background: linear-gradient(180deg, hsl(240 4% 17%) 0%, hsl(240 5% 11%) 100%) !important;
  border: 1px solid hsl(240 5% 8%) !important;
  border-top-color: hsl(240 4% 24%) !important;
  box-shadow: var(--bevel-raised) !important;
  transition: transform .08s ease, box-shadow .08s ease, filter .15s !important;
}
input[type=submit]:hover, input[type=button]:hover, button:not(.modal__close):not(.discussion-subscription-links button):hover,
.list-option-button:hover, .modal__btn:hover, .external-login:hover { filter: brightness(1.12); }
input[type=submit]:active, input[type=button]:active, button:not(.modal__close):active,
.list-option-button:active, .modal__btn:active, .external-login:active, .mobile-nav-opener:active,
.open-sidebar:active, #gf-shadcn-toggle:active, .install-link:active, .install-help-link:active,
.pagination > a[href]:active, .pagy > a[href]:active {
  transform: translateY(1px) !important;
  box-shadow: var(--bevel-pressed) !important;
  filter: brightness(0.95);
}

/* primary buttons: bright beveled */
form.new_user input[type=submit], .modal__footer .modal__btn.modal__accept, .post-reply input[type=submit],
.edit-comment-form input[type=submit], form input[type=submit][name=commit],
.install-link, .install-link:visited, .install-link:hover {
  background: linear-gradient(180deg, #ffffff 0%, #e4e4e7 100%) !important;
  color: hsl(var(--primary-foreground)) !important;
  border: 1px solid #a1a1aa !important; border-top-color: #fff !important;
  box-shadow: inset 0 1px 0 #fff, inset 0 -2px 0 rgb(0 0 0 / 0.12), 0 1px 1px rgb(0 0 0 / 0.5), 0 6px 14px -4px rgb(0 0 0 / 0.6) !important;
  text-shadow: 0 1px 0 rgb(255 255 255 / 0.6) !important;
}
.install-link:active, .modal__footer .modal__btn.modal__accept:active, form.new_user input[type=submit]:active {
  box-shadow: inset 0 2px 4px rgb(0 0 0 / 0.25) !important;
  background: linear-gradient(180deg, #e4e4e7, #f4f4f5) !important;
}
.install-help-link, .install-help-link:visited, .install-help-link:hover {
  background: linear-gradient(180deg, hsl(240 4% 20%), hsl(240 5% 13%)) !important;
  border: 1px solid hsl(240 5% 8%) !important; border-top-color: hsl(240 4% 27%) !important; border-left: 0 !important;
  box-shadow: var(--bevel-raised) !important;
}

/* fields: recessed wells */
input[type=text], input[type=email], input[type=password], input[type=search], input[type=url],
input[type=number], input:not([type]), select, textarea {
  background-color: hsl(240 8% 5%) !important;
  border-color: hsl(240 5% 8%) !important;
  border-bottom-color: hsl(240 4% 20%) !important;
  box-shadow: var(--bevel-recessed) !important;
}
input:focus, select:focus, textarea:focus {
  box-shadow: var(--bevel-recessed), 0 0 0 3px hsl(var(--ring) / 0.15) !important;
}

/* code wells */
pre, .code-container pre.prettyprint, #ace-editor.ace-tm {
  border-color: hsl(240 6% 7%) !important; border-bottom-color: hsl(240 4% 18%) !important;
  box-shadow: inset 0 2px 6px rgb(0 0 0 / 0.55), 0 1px 0 hsl(0 0% 100% / 0.04) !important;
}
:not(pre) > code { box-shadow: inset 0 1px 1px rgb(0 0 0 / 0.4), 0 1px 0 hsl(0 0% 100% / 0.04); }

/* badges & rating pills: tiny domed chips */
.badge, .good-rating-count, .ok-rating-count, .bad-rating-count, .rating-icon {
  background-image: linear-gradient(180deg, hsl(0 0% 100% / 0.08), hsl(0 0% 0% / 0.12)) !important;
  box-shadow: inset 0 1px 0 hsl(0 0% 100% / 0.1), 0 1px 1px rgb(0 0 0 / 0.45);
}

/* pagination current page: pressed */
:is(.pagination, .pagy) .current { background: hsl(240 6% 6%) !important; box-shadow: var(--bevel-pressed) !important; }
.pagination > a[href], .pagy > a[href] {
  background: linear-gradient(180deg, hsl(240 4% 15%), hsl(240 5% 10%)) !important;
  border: 1px solid hsl(240 5% 8%) !important; border-top-color: hsl(240 4% 22%) !important;
  box-shadow: var(--bevel-raised) !important;
}

/* =====================================================================
   MOBILE (Greasy Fork's own breakpoints are 920px for the header and 800px
   for the rest. An iPhone in landscape can be wider than either.)
   ===================================================================== */
html { -webkit-tap-highlight-color: transparent; }
a, button, input, select, textarea, .mobile-nav-opener, .open-sidebar, .close-sidebar { touch-action: manipulation; }

@media (hover: none) {
  .script-list li:not(.ad-entry):hover { background: transparent; }
  .script-list li:not(.ad-entry):active { background: hsl(var(--accent) / 0.45); }
  input[type=submit]:hover, input[type=button]:hover, button:not(.modal__close):not(.discussion-subscription-links button):hover,
  .list-option-button:hover, .modal__btn:hover, .external-login:hover { filter: none; }
}

/* header: the site swaps its nav for the menu button at 920px */
@media screen and (max-width: 920px) {
  html { scroll-padding-top: calc(4.5rem + env(safe-area-inset-top)); }

  /* page gutters */
  body > .width-constraint, #main-header .width-constraint { margin-left: 0.75rem !important; margin-right: 0.75rem !important; }

  /* compact header */
  #main-header { padding: max(0.375rem, env(safe-area-inset-top)) 0 0.375rem !important; }
  #main-header .width-constraint { padding: 0 !important; display: flex; align-items: center; min-height: 3rem; }
  #site-name { margin-left: 0 !important; display: flex; align-items: center; gap: 0.5rem; }
  #site-name img { width: 2.25rem !important; height: 2.25rem !important; border-radius: 9999px; box-shadow: 0 0 0 1px hsl(240 4% 20%), 0 2px 6px rgb(0 0 0 / 0.6); filter: none; }
  #site-name-text { margin: 0 !important; }
  #site-name-text h1 { font-size: 1.375rem !important; line-height: 1 !important; margin: 0 !important; }

  /* menu button */
  .mobile-nav-opener {
    top: 50% !important; right: 0 !important; transform: translateY(-50%);
    width: 2.75rem; height: 2.75rem; padding: 0 !important; border-radius: calc(var(--radius) + 2px);
    display: flex; align-items: center; justify-content: center;
    font-size: 1.25rem !important; line-height: 1; color: hsl(var(--foreground)) !important;
  }
  .mobile-nav-opener:active { transform: translateY(calc(-50% + 1px)) !important; }

  /* menu sheet */
  #mobile-nav nav {
    position: fixed !important; top: calc(3.75rem + env(safe-area-inset-top)) !important;
    left: 0.75rem; right: 0.75rem !important; width: auto;
    max-height: calc(100dvh - 5rem - env(safe-area-inset-top)); overflow-y: auto; -webkit-overflow-scrolling: touch;
    text-align: start !important; font-size: 1rem !important;
    border-radius: calc(var(--radius) + 6px) !important; padding: 0.375rem !important; margin: 0;
  }
  #mobile-nav nav li { list-style: none; }
  #mobile-nav nav li > a {
    display: flex !important; align-items: center; min-height: 2.875rem; padding: 0 0.875rem !important;
    border-radius: var(--radius); font-weight: 500;
  }
  #mobile-nav nav li + li { border-top: 1px solid hsl(240 6% 8%); box-shadow: inset 0 1px 0 hsl(0 0% 100% / 0.03); }
  #mobile-nav nav li > a:active { background: hsl(var(--accent)); box-shadow: var(--bevel-pressed); }
  #mobile-nav nav li.multi-link-nav { padding: 0.75rem 0.875rem !important; }
  #mobile-nav nav li.multi-link-nav a { min-height: 0; padding: 0 !important; font-weight: 600; }
  #mobile-nav nav select { margin: 0.5rem 0.25rem !important; width: calc(100% - 0.5rem); }
}

/* The full-size header would cover a third of a phone in landscape. */
@media screen and (min-width: 921px) and (max-height: 500px) {
  html { scroll-padding-top: 0.75rem; }
  #main-header { position: relative; }
}

/* touch sizes: small screens, and any touch screen however wide */
@media screen and (max-width: 800px), (pointer: coarse) {
  /* forms: 16px stops iOS from zooming on focus */
  input[type=text], input[type=email], input[type=password], input[type=search], input[type=url],
  input[type=number], input:not([type]), select, textarea { font-size: 16px !important; min-height: 2.75rem; }
  input[type=submit], input[type=button], button:not(.modal__close):not(.discussion-subscription-links button), .list-option-button { min-height: 2.75rem; font-size: 0.9375rem; }
  #nav-user-info select, #nav-user-info input { font-size: 16px !important; }

  /* pagination: tappable */
  .pagination > a, .pagination > em, .pagination > span, .pagy > a { min-width: 2.75rem; height: 2.75rem; }

  /* theme toggle */
  #gf-shadcn-toggle { width: 2.75rem; height: 2.75rem; }
}

@media screen and (max-width: 800px) {
  body { font-size: 0.9375rem; }

  .script-list-description { padding: 0 0.25rem !important; margin: 0.75rem 0; font-size: 0.8125rem; color: hsl(var(--muted-foreground)); }

  /* cards */
  .script-list, .discussion-list, .text-content, .user-list, .notification-list, #script-info {
    border-left: 1px solid hsl(240 4% 18%) !important; border-right: 1px solid hsl(240 4% 18%) !important;
    border-radius: calc(var(--radius) + 6px) !important;
  }
  .script-list li:not(.ad-entry) { padding: 0.875rem 1rem !important; }
  .script-list h2 { font-size: 1rem !important; line-height: 1.35; }
  .script-list .description { font-size: 0.8125rem !important; line-height: 1.5; }
  .inline-script-stats { display: grid !important; grid-template-columns: auto 1fr; column-gap: 0.75rem; row-gap: 0.125rem; }
  .inline-script-stats dt { text-align: left !important; }

  /* script page */
  #script-info { padding: 0 1rem 1rem !important; }
  #script-info header h2 { font-size: 1.375rem !important; }
  #script-description { font-size: 0.9rem; }
  .tabs {
    flex-wrap: nowrap !important; overflow-x: auto; -webkit-overflow-scrolling: touch; scrollbar-width: none;
    margin: 0 -1rem 1rem !important; padding: 0.375rem 1rem 0 !important;
  }
  .tabs::-webkit-scrollbar { display: none; }
  .tabs > * { flex: none; }
  .tabs > * > * { padding: 0.625rem 0.875rem !important; }
  #additional-info { padding: 1rem !important; margin: 0 -1rem !important; }

  /* install: full-width, thumb-sized */
  #install-area { display: flex !important; width: 100%; }
  .install-link { flex: 1; justify-content: center; height: 3rem !important; font-size: 1rem !important; }
  .install-help-link { height: 3rem !important; width: 3rem; justify-content: center; padding: 0 !important; }

  /* filters sidebar as a floating panel */
  .open-sidebar {
    width: 2.75rem; height: 2.75rem; display: flex !important; align-items: center; justify-content: center;
    border-radius: var(--radius) !important; margin: 0 0 0.5rem 0.5rem !important; font-size: 1.125rem; padding: 0 !important;
    color: hsl(var(--foreground)) !important;
  }
  .sidebar {
    width: min(85vw, 20rem) !important; right: 0 !important; top: 0 !important;
    padding: 0 1rem 1rem !important; box-shadow: var(--bevel-raised-lg) !important;
    background: var(--bevel-sheen), hsl(var(--popover)) !important;
    border: 1px solid hsl(240 4% 20%) !important;
  }
  .close-sidebar {
    display: flex !important; align-items: center; min-height: 3rem; border-radius: calc(var(--radius) + 4px) calc(var(--radius) + 4px) 0 0 !important;
    margin: 0 -1rem 1rem !important; padding: 0 1rem !important; font-weight: 600;
  }
  .sidebar.collapsed { display: none !important; }
  .sidebarred-main-content { max-width: 100% !important; }
  .list-option-group li { margin: 0; padding: 0; }
  .list-option-group a { min-height: 2.75rem; display: flex !important; align-items: center; padding-top: 0 !important; padding-bottom: 0 !important; }
  .list-option-group .list-current { min-height: 2.75rem; display: flex !important; align-items: center; padding-top: 0 !important; padding-bottom: 0 !important; }
  .list-option-group .list-current a { min-height: 0; padding: 0 !important; }
  .script-list, .discussion-list, .user-list { clear: both; }
  /* filter button gets a sliders icon so it isn't a second ☰ */
  .open-sidebar { font-size: 0 !important; }
  .open-sidebar::before {
    content: ""; width: 1.125rem; height: 1.125rem; background: currentColor;
    -webkit-mask: var(--icon-sliders) center / contain no-repeat; mask: var(--icon-sliders) center / contain no-repeat;
  }

  /* discussions */
  .discussion-meta, .comment-meta { flex-wrap: wrap; gap: 0.25rem 0.5rem; }
  .discussion-meta-item { flex: 1 1 auto !important; margin: 0 !important; }
  a.discussion-title { white-space: normal !important; padding-bottom: 0.625rem !important; }
  .discussion-snippet { font-size: 0.875rem; line-height: 1.5; }
  .discussion-meta { font-size: 0.75rem; }
  .comment { padding: 0.875rem 1rem; }

  /* code */
  pre, code { font-size: 0.75rem; }
  .prettyprint ol.linenums { padding-left: 5em; }

  /* dialogs become bottom sheets */
  .modal__container, dialog {
    width: 100% !important; max-width: 100% !important; margin: 0 !important;
    position: fixed !important; left: 0; right: 0; bottom: 0; top: auto;
    border-radius: 1rem 1rem 0 0 !important; padding: 1.25rem 1rem calc(1rem + env(safe-area-inset-bottom)) !important;
    max-height: 85dvh; overflow-y: auto;
  }
  .modal__footer .modal__btn { flex: 1; }

  /* theme toggle clears the home indicator */
  #gf-shadcn-toggle { right: 0.75rem; bottom: calc(0.75rem + env(safe-area-inset-bottom)); width: 2.75rem; height: 2.75rem; opacity: 0.8; }
}
`;

const TOGGLE_OFF_CSS = `
#gf-shadcn-toggle{position:fixed;right:1rem;bottom:1rem;z-index:2147483000;width:2.5rem;height:2.5rem;border-radius:9999px;
display:inline-flex;align-items:center;justify-content:center;padding:0;cursor:pointer;background:#fff;color:#18181b;
border:1px solid #e4e4e7;box-shadow:0 4px 12px rgb(0 0 0/.15);opacity:.6}#gf-shadcn-toggle:hover{opacity:1}`;

const read = () => {
  try {
    return localStorage.getItem(STORAGE_KEY) !== '0';
  } catch {
    return true;
  }
};
const write = (v) => {
  try {
    localStorage.setItem(STORAGE_KEY, v ? '1' : '0');
  } catch {
    /* storage unavailable */
  }
};

function applyStyle(enabled) {
  let el = document.getElementById(STYLE_ID);
  if (!el) {
    el = document.createElement('style');
    el.id = STYLE_ID;
    (document.head || document.documentElement).appendChild(el);
  }
  el.textContent = enabled ? css : TOGGLE_OFF_CSS;
  document.documentElement.classList.toggle('gf-shadcn-dark', enabled);
  let meta = document.querySelector('meta[name="theme-color"]#gf-shadcn-meta');
  if (enabled && !meta && document.head) {
    meta = document.createElement('meta');
    meta.name = 'theme-color';
    meta.id = 'gf-shadcn-meta';
    meta.content = '#09090b';
    document.head.appendChild(meta);
  } else if (!enabled && meta) {
    meta.remove();
  }
}

// Keep our <style> last in <head> so it wins over the site's stylesheet.
// Capped per second: another extension that also keeps its style last would
// otherwise trade places with ours forever.
let moves = 0;
let movesSince = 0;
function keepLast() {
  const el = document.getElementById(STYLE_ID);
  if (!el || !document.head || el === document.head.lastElementChild) return;
  const now = Date.now();
  if (now - movesSince > 1000) {
    moves = 0;
    movesSince = now;
  }
  if (++moves > 20) return;
  document.head.appendChild(el);
}

const ICON_MOON =
  '<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>';
const ICON_SUN =
  '<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>';

function addToggle() {
  if (document.getElementById('gf-shadcn-toggle')) return;
  const btn = document.createElement('button');
  btn.id = 'gf-shadcn-toggle';
  btn.type = 'button';
  const paint = () => {
    const on = read();
    btn.innerHTML = on ? ICON_SUN : ICON_MOON;
    btn.title = on
      ? 'Switch to Greasy Fork default theme'
      : 'Switch to shadcn dark theme';
    btn.setAttribute('aria-label', btn.title);
  };
  btn.addEventListener('click', () => {
    const next = !read();
    write(next);
    applyStyle(next);
    paint();
  });
  paint();
  document.body.appendChild(btn);
}

// Inject as early as possible to avoid a light flash. At the very start of
// document-start there may be no <html> element yet, so wait for one.
if (document.documentElement) {
  applyStyle(read());
} else {
  new MutationObserver((_, obs) => {
    if (document.documentElement) {
      obs.disconnect();
      applyStyle(read());
    }
  }).observe(document, { childList: true });
}

// Optional webfont (Inter). Falls back to system-ui if it doesn't load.
function addFont() {
  if (document.getElementById('gf-shadcn-font')) return;
  const link = document.createElement('link');
  link.id = 'gf-shadcn-font';
  link.rel = 'stylesheet';
  link.href =
    'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap';
  document.head.appendChild(link);
}

const onReady = () => {
  // Run again even if the style is already in: at document-start there is
  // usually no <head> yet, so the theme-color <meta> couldn't be added then.
  applyStyle(read());
  addFont();
  keepLast();
  addToggle();
  // Re-assert order if the site injects styles into <head> later.
  new MutationObserver(keepLast).observe(document.head, { childList: true });
};
if (document.readyState === 'loading')
  document.addEventListener('DOMContentLoaded', onReady, { once: true });
else onReady();
