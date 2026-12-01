# Architecture and release lifecycle

Palinode is a static HTML, CSS, and browser JavaScript application. It has no framework, application build step, application backend, or npm dependencies. `package.json` provides local development, behavior test, and static check commands, not a runtime package.

## Runtime files

| File | Role |
| --- | --- |
| `index.html` | Semantic page structure, textarea, release controls, canvas, release guide, FAQ, and external source links |
| `app.js` | Input state, character count, release state machine, Canvas 2D planning and drawing, tab interaction, and navigation reset |
| `styles.css` | Component and page styling, responsive layout, and component reduced motion rules |
| `tokens.css` | Shared design tokens and font stacks |
| `base.css` | Global browser element styling and reduced motion handling |
| `scripts/serve.mjs` | Local static HTTP server built from Node core modules |

`index.html` loads `styles.css` and defers `app.js`. The stylesheet imports `tokens.css` and `base.css`. The browser also requests Mona Sans through Google Fonts. There are no other third-party page resources in the application source.

Validation and deployment are separate from the runtime. `tests/` contains the Node behavior tests and browser harness, `scripts/check.mjs` contains static project checks, and `.github/workflows/pages.yml` packages and deploys the static application. See [development and testing](development.md) and [the deployment guide](deployment.md).

## Browser state

The application is an immediately invoked function expression in `app.js`. It queries the required writer elements once and returns without enabling the release button if any are missing.

The main writer state values are:

| Value | Purpose | Cleanup |
| --- | --- | --- |
| `thought.value` | Current textarea contents | Set to an empty string on completion and navigation reset |
| `releasedText` | Trimmed string used to build the release | Set to an empty string on completion and navigation reset |
| `particles` | Temporary drawing plan for non-whitespace characters | Set to an empty array on completion and navigation reset |
| `frame` | Current `requestAnimationFrame` identifier | Cancelled on completion and navigation reset |
| `phase` | `editing`, `releasing`, or `released` | Controls release actions; navigation reset restores `editing` |
| `duration` | Total standard release time, set to `3200` milliseconds | Constant |

None of these values is written to localStorage, cookies, an analytics endpoint, or an application server.

## Release lifecycle

### 1. Editing

The `input` listener updates the count using `thought.value.length`. This is a UTF-16 code unit count and matches the textarea's `maxlength="280"`. The Clear button appears only while editing with non-empty input.

The default helper text is `Command or Control + Enter also releases.` Clearing the field empties its value, clears the invalid state, restores this helper text, updates the count, and returns focus to the textarea.

Release accepts `Ctrl+Enter` and `Cmd+Enter` in addition to the button. Blank and whitespace-only input is rejected with an error message and `aria-invalid="true"`.

### 2. Starting a release

The release function stores `thought.value.trim()` in `releasedText`. It then:

- Sets `phase` to `releasing`.
- Disables the release button and marks it busy.
- Makes the textarea read-only and marks it busy.
- Hides the Clear button.
- Changes the help text to `Releasing…`.
- Adds the writer's releasing class.
- Reveals the canvas.

If `prefers-reduced-motion: reduce` matches, the code calls `finishRelease()` immediately. It does not create a particle plan in that path.

### 3. Planning particles

With standard motion, `makeParticles()` measures the canvas and caps the drawing pixel ratio at 2. It reads the textarea's computed typography and padding, wraps text to the available width with `fitLines()`, and reduces the drawing font size within a bounded loop if the lines do not fit the available height.

`Array.from()` iterates the wrapped lines by Unicode code point. Non-whitespace characters become particle objects containing the character, starting coordinates, drift, sway, rotation angle, and delay. This drawing iteration does not change the textarea's UTF-16 length limit.

The particle plan is temporary application memory. It is not a saved representation or a recovery feature.

### 4. Drawing

`drawRelease()` compares elapsed time with the 3.2 second duration. For each particle it calculates eased position, sway, rotation, and opacity, then draws the character with Canvas 2D.

While the release is incomplete and reduced motion is not requested, the function schedules another animation frame. Otherwise it calls `finishRelease()`. A media query change listener also calls `finishRelease()` if reduced motion becomes active during release.

### 5. Finishing and cleanup

The central cleanup assignments are:

```js
releasedText = '';
particles = [];
thought.value = '';
thought.readOnly = false;
```

The complete `finishRelease()` function also cancels the animation frame, clears and hides the canvas, removes busy and releasing states, enables the release button, updates its label, sets `phase` to `released`, announces the confirmation through the help region, and updates the count.

Selecting **Write another thought** returns to editing and focuses the textarea. Typing after a completed release also returns the interface to editing.

## Three-state release guide

The Write, Release, and Gone guide is independent of the live writer's phase. Its Release panel is a still frame made from actual letter-level spans grouped inside word spans. CSS applies offsets and opacity to those letters. It does not run a second particle animation.

The source markup initially leaves all three panels available without a `hidden` attribute. After JavaScript loads, `selectTab(0)` selects Write, gives it `tabIndex = 0`, sets the other tabs to `-1`, and hides the non-selected panels.

Clicking a tab selects it. ArrowRight and ArrowLeft move through the tabs with wrapping, while Home and End select the first and last tabs. These keys call `preventDefault()` and move focus to the selected tab.

Every selection updates all three parts of the interface together:

- `aria-selected` on each tab.
- The roving `tabIndex` on each tab.
- Each corresponding panel's `hidden` property.

Keyboard selection also moves DOM focus. This keeps focus, selection, tab order, and visible content synchronized.

## Navigation reset

`resetAfterNavigation()` handles every `pagehide` event. It also runs for a `pageshow` event when `event.persisted` is true, which covers restoration from the browser's back-forward cache.

The reset:

- Cancels the pending animation frame.
- Clears and hides the canvas.
- Clears `releasedText`, `particles`, and `thought.value`.
- Makes the textarea writable and removes busy and invalid states.
- Removes the writer's releasing class.
- Enables the release button, clears its busy state, and restores `Release a thought`.
- Sets `phase` back to `editing`.
- Restores the default shortcut helper text.
- Resets the character count to zero and hides Clear.

This is a full writer and release UI reset, not just text deletion. A cached page restoration does not restore the previous thought, a partially completed animation, or a stale busy state. Palinode does not save a draft before navigation or offer recovery after a reload.

This application cleanup is not a claim about every browser feature. The textarea sets `spellcheck="false"`, but extensions, accessibility tools, session features, crash reporting, and other device software can have separate behavior. See [the privacy notes](privacy.md).

## Local development server

`scripts/serve.mjs` uses Node core HTTP, filesystem, path, and process modules. It serves files from the current working directory, defaults to `127.0.0.1:7100`, and accepts `--host`, `--port`, `HOST`, and `PORT`.

It sends `Cache-Control: no-store` and `X-Content-Type-Options: nosniff` for successful local responses. This is a small development server, not the deployment architecture. GitHub Pages supplies production HTTP behavior for the intended deployment.

## Failure and fallback boundaries

Writing remains possible without JavaScript, but release requires it. The HTML includes a `noscript` explanation. Because the source markup does not initially hide the guide panels, all three explanatory states remain available without JavaScript.

If Mona Sans is blocked or unavailable, the browser uses the system sans-serif fallback stack. The writing and release logic does not depend on the font request succeeding.

The canvas has a text alternative describing the letter release. Motion is decorative to the final outcome: reduced motion reaches the same cleared state without drawing the animation.
