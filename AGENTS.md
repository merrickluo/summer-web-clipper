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
- Link dependencies instead of reinstalling: `ln -s <checkout>/node_modules .worktrees/<slug>/node_modules`.
- Run tests and builds inside the worktree. Leave the main checkout clean.

## Build/Test Commands
- `npm run build:chrome` / `npm run build:firefox` - Platform builds into `public/`
- `npx tsc --noEmit` - Typecheck
- `npm test -- src/lib/readbility.test.ts` - Single test file
- `npm test` - Full suite
- `npm run package` - Creates .zip for store submission

## Verifying With Playwright
Load the built extension into Chromium and drive it end to end. Unit tests do not cover extension APIs, storage events, or the overlay.

1. Build `public/` with `npm run build:chrome`.
2. Copy it and add `"host_permissions": ["<all_urls>"]` to the copy's `manifest.json`. The test copy needs the permission because the action click that grants `activeTab` cannot be scripted; inject the content script directly instead (step 6).
3. Launch a persistent context with `channel: "chromium"` and `headless: true`. Plain `headless: true` uses the headless shell, which ignores extensions.
   ```js
   const ctx = await chromium.launchPersistentContext(profile, {
     headless: true,
     channel: "chromium",
     args: [`--disable-extensions-except=${ext}`, `--load-extension=${ext}`],
   });
   ```
4. Read the extension id from the service worker URL: `new URL(ctx.serviceWorkers()[0].url()).host`. The id derives from the unpacked path, so never hardcode it.
5. Seed storage from the service worker: `sw.evaluate(() => chrome.storage.local.set({...}))`.
6. Open the page, find its tab id, and inject the content script: `chrome.scripting.executeScript({target: {tabId}, files: ["dist/content.js"]})`.
7. The overlay renders in a shadow root: `document.getElementById("swc-root").shadowRoot`.
8. Drive the UI: options page at `chrome-extension://<id>/options.html`, provider select `#summarizers`, model input `input[list="claude-model-options"]` (or the matching provider), overlay toggle `window.dispatchEvent(new CustomEvent("swc:toggle-overlay"))`, close with `Escape`.
9. Use a fresh profile directory per run, and headless only: this environment has no X server.
10. To prove a fix, run the same script against an `origin/main` build. The old behavior must differ.

The Playwright library ships with the shared `playwright-mcp` mise package. Import it from `~/.local/share/mise/installs/npm-playwright-mcp/<version>/node_modules/.mise/playwright@<version>/node_modules/playwright/index.mjs`. Add `@playwright/test` when the harness becomes permanent.
