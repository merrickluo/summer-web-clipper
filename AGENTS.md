# Summer Web Clipper - Browser Extension Agent Guide

## Data Flow Architecture
```
User Click → Background Script → Inject Content Script → Parse Page
    ↓              ↓                    ↓                    ↓
Action Icon   injects script    React Overlay    Text/Transcript
                   ↓                    ↓                    ↓
              waits for msg    Send to Background  ← ← ← ← ← ↓
                   ↓                    ↓
              API Call (fetch)          ↓
                   ↓                    ↓
              Send Response → → → Display Result
```
**When making changes**: Content scripts gather data and send messages to background. Background handles external APIs and sends responses back to content.

## Critical Extension Constraints
- **Content scripts execute in isolated world**: DOM access only, cannot make external network requests
- **Background script handles all external API calls**: All fetch() to AI providers must happen here
- **Messages between contexts must be JSON-serializable**: No functions, DOM nodes, or circular references
- **Async message handlers must return true**: Required for chrome.runtime.onMessage to wait for sendResponse
- **localStorageGet/Set are function names**: These wrap chrome.storage.local, not DOM localStorage API
- **Both Chrome and Firefox use chrome.* namespace**: Firefox supports chrome.* APIs, not just browser.*

## Key Files & Message Patterns
- `src/lib/browser.ts` - Chrome/Firefox API wrapper (both use chrome.* namespace)
- `src/lib/settings.ts` - Settings via localStorageGet/Set functions (not window.localStorage)
- Content→Background: `{action: "summarize"|"export", payload: data}`
- Background→Content: `{action: "parse_document"|"open_url"}`
- Response format: `{type: "error"|"success", payload: any}`

## Worktrees
- Every change uses a worktree at `.worktrees/<slug>`, branch named for the change (`fix/...`, `chore/...`). The directory is git-ignored.
- Base it on `origin/main`: `git worktree add .worktrees/<slug> -b <branch> origin/main`.
- Run `pnpm install` in the worktree. pnpm reuses the shared content-addressable store, so dependencies are not copied into each worktree.
- Run tests and builds inside the worktree. Leave the main checkout clean.

## Build/Test Commands
- `pnpm run build:chrome` / `pnpm run build:firefox` - Platform builds into `public/`
- `pnpm exec tsc --noEmit` - Typecheck
- `pnpm test src/lib/readbility.test.ts` - Single test file
- `pnpm test` - Full suite
- `pnpm run package` - Creates .zip for store submission

## Verifying With Playwright
Use `playwright-cli` (mise-managed `npm:@playwright/cli`) to load the built extension into Chromium and drive it end to end. Unit tests do not cover extension APIs, storage events, or the overlay.

1. Build `public/` with `pnpm run build:chrome`.
2. Copy `public/` and patch the copy's `manifest.json`:
   - `"host_permissions": ["<all_urls>"]` so the test can inject the content script; the action click that grants `activeTab` cannot be scripted.
   - `"content_scripts": [{"matches": ["http://127.0.0.1:8765/*"], "js": ["dist/content.js"]}]` so the overlay mounts without the action.
3. Write `.playwright/cli.config.json` (loaded automatically, or pass `--config`):
   ```json
   {
     "browser": {
       "browserName": "chromium",
       "isolated": false,
       "userDataDir": "/tmp/swc-playwright-profile",
       "launchOptions": {
         "channel": "chromium",
         "args": [
           "--disable-extensions-except=/tmp/swc-ext",
           "--load-extension=/tmp/swc-ext"
         ]
       }
     }
   }
   ```
   `isolated: false` is required. The default isolated launch adds `--no-startup-window`, and Chrome blocks the unpacked extension there. `channel: "chromium"` selects the full Chromium build; the default headless shell ignores extensions.
4. Open the page: `playwright-cli --config .playwright/cli.config.json open http://127.0.0.1:8765/article.html`.
5. Read the overlay: `playwright-cli eval "document.getElementById('swc-root').shadowRoot.querySelector('p[title]').textContent"`.
6. Get the extension id and seed settings through the service worker:
   ```bash
   playwright-cli run-code "async (page) => page.context().serviceWorkers()[0].url()"
   playwright-cli run-code "async (page) => page.context().serviceWorkers()[0].evaluate(() => chrome.storage.local.set({...}))"
   ```
   The id derives from the unpacked path, so never hardcode it.
7. Drive settings in `chrome-extension://<id>/options.html`: open the page with `tab-new`, click the `Summary` tab (ref from `snapshot`), then use the provider select `#summarizers` and the model input `input[list="claude-model-options"]` (or the matching provider). Switch tabs with `tab-list` and `tab-select <index>`.
8. Toggle the overlay with `window.dispatchEvent(new CustomEvent("swc:toggle-overlay"))`; close it with `Escape`.
9. Use a fresh profile directory per run, and headless only: this environment has no X server.
10. To prove a fix, run the same flow against an `origin/main` build. The old behavior must differ.

With a test copy that keeps `content_scripts`, no service worker access is needed; the service worker is only for seeding storage.
