# Contributing to Palinode

Palinode is a small static browser ritual. Contributions should protect that focus: write a thought, release it, and leave no application copy behind.

For substantial changes, open an issue first to explain the problem and proposed scope. For a focused fix, a clear pull request is enough. Do not include real personal thoughts or other sensitive text in issues, tests, screenshots, or sample data.

## Local workflow

1. Fork and clone the repository, or create a branch in your local copy.
2. Start from the repository root.
3. Run the local server:

   ```sh
   npm run dev
   ```

4. Open `http://127.0.0.1:7100`.
5. Make a focused change.
6. Run the available validation:

   ```sh
   npm test
   npm run check
   ```

7. Review the affected page behavior and documentation.
8. Report the checks you actually ran, their observed results, and any checks that remain unverified.

No `npm install` step is needed. Palinode has no runtime or development npm dependencies and no application build step.

To use a different local address:

```sh
npm run dev -- --host 127.0.0.1 --port 8080
```

Keep the default loopback binding unless you deliberately need to expose the server to another device.

## Product constraints

A change should preserve these behaviors unless the project deliberately revises its concept and documentation:

- Keep the thought limit at 280 UTF-16 code units. A visible character can count as more than one unit.
- Keep the standard release duration at 3.2 seconds.
- Clear immediately when reduced motion is preferred, including when the preference changes during an active release.
- Clear the textarea, released text, temporary particle plan, canvas, and pending animation work at completion.
- Reset all transient writer state and restore the initial release controls on `pagehide` and persisted `pageshow` restoration.
- Keep `spellcheck="false"` on the textarea. Browser extensions and other software remain outside the application's control.
- Provide no account, application backend, analytics, cookies, localStorage, undo, or recovery.
- Do not add thought text to URLs, network requests, logs, error reports, or persistent storage.
- Keep Google Fonts as the only third-party page resource. Any proposed new external resource needs explicit privacy and design review.
- Preserve the local system font fallback when Mona Sans cannot be loaded.
- Do not add npm dependencies or an application build requirement for convenience.

If a change alters data handling, update [the privacy notes](docs/privacy.md) in the same contribution. If it changes release behavior or navigation cleanup, update [the architecture guide](docs/architecture.md) and usage documentation as needed.

## Design constraints

Palinode uses Hallmark v2.0.0 with these choices:

- Atmospheric genre.
- Midnight theme.
- Conversational FAQ shape.
- Stage hero.
- The working product as the main visual, with no photographs.

Keep the writer and release interaction at the center of the page. Preserve the three-state Write, Release, and Gone guide, its letter-level Release still frame, before and after panels, requirements, native FAQ disclosures, real cleanup code excerpt, source links, and footer. New decoration should not compete with the act of writing.

Use the existing tokens in `tokens.css` and shared rules in `base.css` before adding component-specific values to `styles.css`. The visual system uses a dark cool palette, Mona Sans with system fallbacks, fluid type, generous spacing, hairline rules, and restrained motion. Keep focus states visible and responsive layouts readable.

Keep local `.hallmark/` metadata intact during unrelated changes. It is excluded from publication; record durable design decisions in `docs/concept-and-design.md`. Do not replace the working product with a screenshot or a generated decorative image.

## Accessibility requirements

Preserve semantic HTML, the skip link, labelled controls, visible focus, native FAQ disclosures, and clear status messages. Maintain the `Ctrl+Enter` or `Cmd+Enter` release shortcut and the helper text that describes it.

For the three-state tabs, preserve click selection, ArrowLeft and ArrowRight wrapping, Home and End, keyboard focus movement, roving `tabindex`, `aria-selected`, and hidden panel synchronization. Keep all panels available in the source markup before JavaScript initializes the switcher.

Do not communicate release state through motion or color alone. Reduced motion must lead to the same final state without the moving letters. Navigation restoration must not bring back a stale busy, invalid, or releasing state.

Review keyboard operation, focus order, status announcements, text resizing, narrow layouts, and reduced motion after relevant changes. Read [the accessibility guide](docs/accessibility.md) for implementation details and the manual checklist. No accessibility audit or conformance claim should be added without evidence.

## Validation

The available validation commands are:

```sh
npm test
npm run check
```

`npm test` uses Node's built-in test runner and the dependency-free harness in `tests/helpers/browser-harness.mjs`. It exercises release behavior, tab interaction, and the static checker without requiring an npm test framework.

`npm run check` runs `scripts/check.mjs`. It checks duplicate IDs, local ID references, label targets, local resource references, required spellcheck and letter-level Release markup, and prohibited persistence APIs in executable JavaScript.

The Pages workflow runs both commands on pushes to `main`, pull requests, and manual workflow dispatches. Pull requests run verification without deploying. Report the result of your own run rather than copying an earlier total. No final passing totals or current rerun result are asserted in this documentation.

Use the [manual checklist](docs/development.md#manual-review-checklist) alongside automated coverage. The fake browser harness does not replace real layout, Canvas rendering, network inspection, assistive technology review, or back-forward cache testing. Keep test contributions dependency-free where practical.

In a pull request, distinguish between:

- Commands run and their observed results.
- Manual behavior checked.
- Behavior not checked.
- Documentation updated to match the change.

## Documentation style

Use plain, direct English. Describe what the source does, not what it is expected to do someday. Mark planned work as planned. Do not invent users, metrics, testimonials, compatibility claims, test results, deployment status, or repository history.

Use relative links for files inside the repository. Keep the public repository URL as `https://github.com/WestSen2/palinode` and describe the Pages URL as intended until it has actually been verified.

## License

By contributing, you agree that your contribution may be distributed under the [MIT license](LICENSE), copyright 2026 Palinode contributors.
