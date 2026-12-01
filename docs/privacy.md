# Privacy notes

Palinode is designed around temporary browser state. The application code does not send thought text to an application server and does not save it for later. That narrow design is not a promise of absolute anonymity or of control over every browser, network, hosting, or device feature.

## What Palinode stores temporarily

While you write, the thought exists in the textarea. During a standard release, `app.js` also creates:

- `releasedText`, a trimmed string used to prepare the visual release.
- `particles`, a temporary array describing how non-whitespace characters should be drawn.
- A Canvas 2D rendering of those characters.
- An animation frame identifier and interface state.

At completion, Palinode clears the textarea, `releasedText`, and `particles`, clears and hides the canvas, and cancels the pending animation frame.

Every `pagehide` event runs a full writer and release UI reset. A `pageshow` event with `event.persisted` set to true runs the same reset when the browser restores the page from its back-forward cache. In addition to clearing text, drawing state, and animation work, this reset restores the initial button, helper text, count, Clear visibility, editing phase, and valid, non-busy interface states.

With reduced motion, the application finishes immediately and does not create the particle plan. The final cleared state is the same.

## What the application does not provide

Palinode has:

- No account or sign-in.
- No application backend or database.
- No analytics or session recording.
- No application code that sets or reads cookies.
- No localStorage or other application draft store.
- No history, undo, or recovery feature.
- No code that sends thought text to GitHub, Google Fonts, or another application endpoint.

The page's statement that nothing is saved refers to this application behavior. It is not a guarantee about browser-managed session features, device backups, extensions, or other software outside Palinode's control.

If you copy a thought before releasing it, that copy and any clipboard history exist outside Palinode. Their retention is governed by the destination and the device, not by the release action.

## Google Fonts

The page requests Mona Sans from Google Fonts. This is the only third-party page resource referenced by the application, and it is loaded by default rather than behind a consent prompt.

`index.html` includes preconnects to `fonts.googleapis.com` and `fonts.gstatic.com`, requests a stylesheet from `fonts.googleapis.com`, and receives font resources through the Google Fonts CSS. Those connections can disclose ordinary connection and request metadata to Google, such as an IP address, browser or client information, and request headers. The exact metadata depends on the browser, network, and response behavior.

Palinode does not add thought text to the font URL or otherwise include the textarea contents in those font requests. The font request happens as part of loading the page, before a release.

Mona Sans is optional for rendering, not optional through an in-page setting. If Google Fonts is blocked, unavailable, or prevented by the network, Palinode falls back to `ui-sans-serif`, `system-ui`, and `sans-serif`. The repository does not bundle a local Mona Sans file. Blocking third-party requests can prevent this font traffic while preserving the core interaction.

External GitHub links are navigations activated by the reader. They are separate from resources that the Palinode page loads automatically.

## Spellcheck is disabled in page markup

The textarea explicitly has `spellcheck="false"`. Palinode disables the element's standard browser spellcheck setting in HTML rather than relying on a browser default. The application does not request spelling suggestions for this field.

This is a page markup control, not a privacy boundary around the whole browser or device. Browser extensions, accessibility software, device management tools, and other programs can have independent access to entered text. Browser-managed features and the exact handling of settings can also vary by browser, operating system, and administrative policy.

Palinode cannot determine or control processing performed by those other tools. Their absence from the application's network log is not proof that no browser-managed or device-level service is active. Review the browser, extensions, and device configuration when the text is sensitive.

## Other browser and device boundaries

Session recovery, crash reporting, synchronization, backups, and security software can also have separate access or retention behavior. Their presence does not mean that they collect Palinode text, but their behavior is outside the application's control.

Palinode cannot guarantee that a public or shared device is free from observation, screenshots, clipboard history, or other software. Use a browser and device configuration you trust for the sensitivity of the thought.

No account and no application analytics do not make network use anonymous. Network providers, security software, and other intermediaries can still observe connection metadata according to their own roles and policies.

## Static hosting

The application has no backend, but a static hosting provider still receives requests for the page and its assets. A provider can process ordinary connection and request metadata and maintain operational logs under its own policies. Palinode does not control or disable those logs.

GitHub Pages is the intended hosting option. Publishing there does not make GitHub a recipient of thought text through Palinode's application code. It does mean that GitHub handles the page requests and associated network metadata.

The local development server is separate from GitHub Pages. It binds to `127.0.0.1` by default and sends successful responses with `Cache-Control: no-store`. That header is a local response policy, not a guarantee about every browser feature or intermediary.

## No recovery

Releasing a thought is intended to be final within Palinode. Reloading, navigating away, closing the page, and restoring a cached page do not produce an application draft or recovery option. The `pagehide` and persisted `pageshow` reset paths prevent the previous writer state from being restored by the application.

If you may need the words later, copy them to a separate destination before release. Understand that doing so creates a copy outside Palinode and changes the privacy and retention situation.

Do not treat Palinode as a secure deletion tool for files, device memory, browser internals, backups, or copies made by other software. Its documented cleanup covers the application values, canvas, and interface state described above.

## Inspect and verify

The public source is intended to make these boundaries reviewable. To inspect a running copy:

1. Review `index.html` for external resources and confirm that the textarea retains `spellcheck="false"`.
2. Review `app.js` for completion cleanup and both navigation reset paths.
3. Inspect network requests during loading, writing, and release.
4. Inspect application storage and cookies.
5. Review extensions, accessibility software, browser-managed features, and device settings separately.
6. Review the hosting provider's policies for operational logs.
7. Confirm that the deployed source matches the copy you reviewed.

These checks describe a procedure, not a completed audit. A modified deployment can behave differently from this source, and no documentation page can establish absolute anonymity.
