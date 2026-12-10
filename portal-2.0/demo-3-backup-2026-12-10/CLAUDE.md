# Portal 2.0 — Demo 3: rules that protect existing behavior

Plain HTML + JS + CSS, no build step. This file lists what must not change by accident, and why.
Read it before editing anything under `portal-2.0/demo-3/`. Keep it short: one screen, one reason per rule.

## Before you edit

1. Run `git status`. Uncommitted changes you did not make belong to another session or person. Do not overwrite, stash, reset or commit them.
2. Before changing a function, event or storage key, grep for everything that uses it.
3. Before listening to an event, grep for where it is dispatched. An event nobody dispatches fails silently
   (`d3-kyb:report-open` had no dispatcher, so the chat stayed blocked after a manual-form run).
4. Do not change behavior the task did not ask for. If a rule below seems wrong, say so and ask.

## Behavior contracts

**Verification levels** — `D3KybSession.PACKAGES` in `js/d3-kyb-session.js`. One radio, one level per run.

| Level | Add-ons offered | Report tabs |
|---|---|---|
| Essentials | none | Overview, Match Signals |
| Insights | Web Insights, UBO Discovery, UBO and PSC Discovery | Overview, Business Details, Match Signals; Owners & UBOs only with a UBO add-on |
| Complete | Web Insights | the Insights tabs plus Owners & UBOs and Web Insights, always |
| Horizon (default) | same as Insights | the Insights tabs plus Business Risk Horizon; Owners & UBOs only with a UBO add-on |

`tabAllowed()` decides. The Web Insights add-on adds the Web Insights tab on any level.

- Business Risk Horizon is a level, never an add-on. "Run Business Risk Horizon" and "View Latest Score" exist only on a finished Insights or Complete report.
- Card names carry no "Business" prefix (Essentials, Insights, Complete, Horizon). Card copy lives in `LEVEL_NOTES`.
- Horizon has no Package select. The Default tag sits on the card itself when it has no select.
- Default level = `DEFAULT_PACKAGE`. Horizon starts with UBO Discovery ticked, every other level with nothing.

**Saved configuration** — `localStorage` key `d3-kyb-config`, version field `v` (now 5).
Raise `v` whenever the shape or the default changes, and migrate in `savedConfig()`. Never silently drop a user's saved country or Finder choice.

**One default, three surfaces** — Settings → Configuration, the manual form's Default configuration card and the AI chat all read the same default through `D3KybSession` / `D3KybPackage`. Change them together or not at all.

**AI chat** — With a default configuration the chat does not ask the package, Finder or add-on questions. It asks for the business only. Edit reopens every question.

**Manual form and chat take turns** — PROVISIONAL (under discussion, may change)
Current behavior, not a settled decision. Do not rework it without asking, and do not treat it as a fixed rule.
When the direction is decided, update this section and remove the PROVISIONAL mark.
- Opening the manual form (`#vb-prefill` visible) blocks the chat panel (`js/d3-kyb-form-focus.js`). Touching only the search field must not block it.
- A verification run (`d3-kyb:verify-ui-ready`) unblocks the chat so it shows progress and the result card.
- "Verify with AI chat" hands the business name and country to the chat. A business the demo registry does not know goes to hand entry with the name filled in. It never ends on "I couldn't match that".

**Conversation history** — `js/d3-chat-history.js` keeps a thread only if it holds a user turn (`.d1-user`).
Every way of starting a verification must add one, including the manual form submit. Without it the report and chat vanish after leaving KYB and nothing appears in Chats.

**Side navigation** — Labs, Settings (Configuration, Org admin) and the "Manage in Settings" link are hidden with `hidden style="display:none"`. The elements stay in the markup so they can be restored. A bare `hidden` attribute loses to the `display:flex` CSS.

**Copy** — The AI disclaimer reads "AI can make mistakes", not "Tru AI". The side menu item is "KYB".

## Single-panel options (`single-panel/`)

Three pages, one codebase. A UI change that applies to every option goes in the shared files; only option-specific rules go in an option file.

| Page | Report | Chat card | Option files |
|---|---|---|---|
| `index.html` (option 1) | right panel | full Overview + accordion | `css/single-panel-result-card.css`, `js/single-panel-panel.js`, `js/result-card.js` |
| `index-in-chat.html` (option 2) | inside the chat first, View report sends it right | compact | `css/single-panel-in-chat.css`, `js/single-panel-in-chat.js` |
| `index-card.html` (option 3) | right panel | compact arrow card | `css/single-panel-card.css`, `js/single-panel-panel.js`, `js/result-card-compact.js` |

Shared by all three: `css/single-panel.css`, `js/single-panel.js` (exposes `window.SinglePanel`; each option file ends with `SinglePanel.start({ place, watch, onReportReady, init })`), `js/report-tabs.js`. Bump `?v=` in all three pages when a shared file changes.

## Where things live

| Area | File |
|---|---|
| Levels, add-ons, saved config, tabs | `js/d3-kyb-session.js` |
| Level cards, Package select, default tag | `js/d3-kyb-package.js` |
| Configuration page, saved-setup line | `js/d3-kyb-config.js` |
| Chat wizard, hand-over from the form | `js/d3-kyb-agent.js` |
| Chat blocked while the manual form is open | `js/d3-kyb-form-focus.js`, `css/d3-kyb-form-focus.css` |
| Manual form submit | `js/d3-kyb-manual-search.js` |
| Report reveal, progress, `verify-ui-ready`, `report-ready` | `js/d3-kyb-report-reveal.js` |
| Conversation history, Chats menu | `js/d3-chat-history.js` |

## Working rules

- Bump the `?v=` query on every changed CSS or JS file in `index.html`. The other pages that load the same file need it too.
- Use TDS components (`tds-*`) and tokens. Do not hand-roll replacements.
- Verify in the browser before reporting: `npx serve` on port 5180, open `/portal-2.0/demo-3/` with the trailing slash, and set `sessionStorage 'd3-signed-in'='true'`.
  Without the trailing slash the page lands on a CSS-less `/sign-in`.
- Reply in the user's language; write all docs, comments and commit messages in English.
- Commit only files you changed. Never push `pages/Experiments/atomic-hero/`, `pages/KYB Results/summary.html` or `portal-2.0/Misc/Loader/tsconfig.tsbuildinfo`.
- Push only when the user says so. Run `git pull --rebase --autostash origin main` first.
- Commit messages end with `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>`.
