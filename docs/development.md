# Development and testing

## Requirements

Use Node.js and npm for local development. They run the static server, behavior tests, and static checks. The deployed browser application uses HTML, CSS, and JavaScript directly. The committed Actions workflow uses Node 22.

There are no runtime or development npm dependencies. No dependency installation or application build step is needed.

## Start locally

From the repository root:

```sh
npm run dev
```

Open `http://127.0.0.1:7100`.

`npm start` runs the same server. The server uses the current working directory as its file root, so start it from the repository root rather than from `scripts/`.

To override the address or port:

```sh
npm run dev -- --host 127.0.0.1 --port 8080
```

The equivalent environment variables are `HOST` and `PORT`. Command-line arguments take precedence. The defaults are `127.0.0.1` and `7100`.

A host such as `0.0.0.0` can expose the development server to other machines on the network. That is a deliberate choice, not a requirement for testing on the same machine.

Stop the local server when finished. It is intended for development, not production deployment.

## Source editing

The application has no generated bundle. Edit the source files directly and reload the browser:

- `index.html` for structure and content.
- `app.js` for release behavior, tab interaction, and navigation cleanup.
- `styles.css` for page and component rules.
- `tokens.css` for shared visual values.
- `base.css` for global element behavior.

Keep documentation synchronized with behavior. In particular, update the privacy notes for data or network changes, the architecture guide for lifecycle changes, and the accessibility guide for semantic or keyboard changes.

If a new runtime file is added, also review the artifact copy step in `.github/workflows/pages.yml`. The Pages deployment includes only the files explicitly copied into `_site`.

## Automated validation

Both validation commands are available:

```sh
npm test
npm run check
```

### Behavior and checker tests

`npm test` runs `node --test tests/*.test.mjs`. The suite uses Node's built-in test runner, `node:vm`, and the dependency-free fake browser harness in `tests/helpers/browser-harness.mjs`.

The tests exercise release validation, standard and reduced motion cleanup, subsequent writing, Clear, release shortcuts, full navigation reset during editing and release, tab clicks and keyboard selection, no-script panel availability, and static-check helper behavior. The harness provides controlled DOM elements, Canvas 2D calls, animation frames, motion preferences, and navigation events.

No final passing totals or current rerun result are claimed in this documentation. Run the command and report the observed result for the exact source being reviewed.

### Static project checks

`npm run check` runs `scripts/check.mjs`. Its checks cover:

- Duplicate HTML IDs.
- Missing `aria-controls` and `aria-describedby` targets.
- Missing `label for` targets.
- Malformed, escaping, or missing local resource references.
- The required `#thought` textarea with `spellcheck="false"`.
- The Release still frame's `.release-word` groups and their single non-whitespace character spans.
- Prohibited persistence APIs in executable JavaScript, including localStorage, sessionStorage, IndexedDB, cookies, Cache Storage, and persistent storage requests.

The JavaScript scan masks comments and literals before looking for persistence APIs so descriptive text is not treated as executable usage. The command reports file, line, and column diagnostics and returns a nonzero exit code when it finds issues.

The checker does not prove accessibility, privacy, visual quality, or the absence of every possible data leak. It checks the specific rules implemented in `scripts/check.mjs`.

## Continuous verification

`.github/workflows/pages.yml` runs `npm test` and `npm run check` in its `verify` job on Ubuntu with Node 22. Verification runs on pushes to `main`, pull requests, and manual workflow dispatches.

Build and deployment run only for non-pull-request events and only after the preceding jobs succeed. A pull request therefore receives verification without publishing its changes. See [the deployment guide](deployment.md) for the artifact and enablement details.

## Coverage boundaries

The fake browser harness is useful for deterministic behavior checks, but it is not a complete browser. It does not establish real font metrics, responsive layout, Canvas pixel output, screen reader behavior, network behavior, or back-forward cache behavior.

Keep automated tests focused on observable contracts such as:

- UTF-16 length counting and the 280 unit boundary.
- Rejection of blank and whitespace-only releases.
- Editing, releasing, released, and return-to-editing transitions.
- Reduced motion before and during release.
- Cleanup of temporary text, drawing values, and interface state.
- Full reset after navigation and persisted restoration.
- Line wrapping and particle planning with long words, paragraphs, and Unicode.
- Tab clicks, arrow-key wrapping, Home and End, focus, selection, tab order, and panel visibility.

Use browser-level and manual review for behavior the harness cannot represent. Do not hide those gaps behind a unit test summary.

## Manual review checklist

This is a checklist to use during development, not a record of completed results.

### Writing and release

- Load the page with JavaScript enabled and confirm that the release control becomes available.
- Type and edit text, check the count, and verify that the field enforces 280 UTF-16 code units.
- Include a supplementary Unicode character and confirm that its code units are reflected in the count.
- Try to release an empty field and a whitespace-only field. Confirm the error state and retained input.
- Use Clear and confirm that the field and count reset, the shortcut helper returns, and focus returns to the textarea.
- Release with the button, `Ctrl+Enter`, and `Cmd+Enter` as applicable.
- Confirm that the field becomes read-only, the controls report busy state, and repeated release actions are ignored during the animation.
- Confirm that letters drift and fade, then finish after approximately 3.2 seconds.
- Confirm that the final textarea is empty, the count is zero, the confirmation is shown, and another thought can be started.
- Include multiple paragraphs, long words, and the maximum allowed input in release checks.

### Reduced motion and navigation lifecycle

- Enable reduced motion before releasing. Confirm immediate cleanup without moving letters.
- Change to reduced motion during a release. Confirm that cleanup finishes immediately.
- Navigate away during editing and during a release. Confirm that no draft is saved.
- Return through the browser's back-forward cache where available. Confirm an empty field, zero count, hidden Clear and canvas, the initial Release a thought button, default shortcut helper, and no stale busy, invalid, or releasing state.
- Confirm that ordinary `pageshow` initialization is not confused with a persisted restoration.
- Disable JavaScript. Confirm that writing still works, all three guide panels remain available, and the page explains that releasing needs JavaScript.

### Keyboard and accessibility

- Start at the browser chrome and move through the page using only the keyboard. Check the skip link, visible focus, writer, buttons, tabs, disclosures, and links.
- Click each Write, Release, and Gone tab and verify selection, roving `tabindex`, and panel visibility.
- Use ArrowRight and ArrowLeft, including wrapping at both ends. Confirm that selection and focus move together.
- Use Home and End and confirm selection and focus on the first and last tabs.
- Use Tab, Enter, and Space to enter, leave, and activate the native tab controls as applicable.
- Open and close each native FAQ disclosure with the keyboard.
- Check accessible names, selected and busy states, error announcements, and the final confirmation with the available accessibility tools.
- Review at browser zoom levels of 200 percent and 400 percent and at narrow viewport widths. Check for clipped controls and unreadable content.
- Verify that color is not the only indicator of an error or release state.

### Network and privacy

- Inspect network requests during page load and release. Expect same-origin application files and Google Fonts traffic, with no thought text added by application code.
- Block Google Fonts and confirm that the local system sans-serif fallback remains usable.
- Inspect cookies, localStorage, and other application storage. Palinode should not create them.
- Confirm that the textarea retains `spellcheck="false"`. Review extensions, accessibility software, and other browser or device features separately because the page cannot control them.
- Navigate to an external source link only when intended. Those navigations are separate from resources loaded by the Palinode page.

### Local server

- Confirm the default URL and custom `--host` and `--port` arguments.
- Confirm that HTML, CSS, JavaScript, and Markdown are served with their expected content types.
- Confirm that missing paths return `404` and that the server serves files from the repository root.

Record what you checked, the environment used, and anything left unchecked. Avoid turning a manual spot check into a general compatibility claim.
