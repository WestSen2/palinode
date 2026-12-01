# Palinode

Write a thought. Watch it go. Keep nothing.

Palinode is an original static browser ritual for words you no longer need. Write up to 280 UTF-16 code units, select **Release a thought**, and watch the letters drift and fade on Canvas 2D for 3.2 seconds. Palinode then clears the text and its temporary particle plan.

Palinode is not a notebook or an archive. It has no account, application backend, analytics, cookies, localStorage, undo, or recovery. If you might need the words later, copy them somewhere else before releasing them.

[Source repository](https://github.com/WestSen2/palinode) · [Concept and design](docs/concept-and-design.md) · [Privacy notes](docs/privacy.md)

## Features

- A working writer with a 280 UTF-16 code unit limit and a live character count.
- A 3.2 second release animation using Canvas 2D, with device pixel ratio capped at 2.
- Immediate cleanup when reduced motion is preferred, including when that preference changes during a release.
- Explicit cleanup of the textarea, released text, particle plan, canvas, and animation frame.
- A full writer and release-state reset on `pagehide` and when a persisted `pageshow` restores the page.
- A three-state Write, Release, and Gone guide with synchronized selection, focus, tab order, and panel visibility. It supports clicks, ArrowLeft, ArrowRight, Home, and End.
- A Release still frame built from individual letter spans, before and after panels, a requirements section, native FAQ disclosures, a real cleanup code excerpt, source links, and a footer.
- A responsive Hallmark design using the atmospheric genre, Midnight theme, Conversational FAQ shape, and Stage hero.
- No runtime or development npm dependencies. No application build step is required.

The only third-party page resources are Mona Sans requests through Google Fonts. Local system sans-serif fonts provide a fallback if the font is unavailable. The textarea sets `spellcheck="false"`, but extensions, accessibility tools, hosting logs, device settings, and other software remain outside Palinode's control. This is not a guarantee of absolute anonymity. Read [the privacy notes](docs/privacy.md) before writing sensitive text.

## Quick start

You need Node.js and npm for the local development server. The browser application itself does not need Node.js or npm.

```sh
git clone https://github.com/WestSen2/palinode.git
cd palinode
npm run dev
```

Open [http://127.0.0.1:7100](http://127.0.0.1:7100).

There is no dependency installation step. Run the command from the repository root because the server serves the current working directory.

To choose another interface or port:

```sh
npm run dev -- --host 127.0.0.1 --port 8080
```

The server defaults to `127.0.0.1:7100`. Binding to another host can expose the development server to other machines. Use a non-loopback host only when you intend to do that.

## Usage

1. Write a thought in the text field. The field accepts at most 280 UTF-16 code units. Some Unicode symbols, including many emoji, use more than one code unit.
2. Use **Clear** to empty the field without running the release ritual.
3. Select **Release a thought**, or press `Ctrl+Enter` or `Cmd+Enter`. The helper text below the field also describes this shortcut.
4. With standard motion, the non-whitespace characters drift and fade for 3.2 seconds. With reduced motion, the release finishes immediately.
5. After cleanup, the field is empty and the confirmation says that the words are gone. Select **Write another thought** or start typing to begin again.

A blank or whitespace-only thought cannot be released. Palinode trims leading and trailing whitespace for the visual release.

Navigating away resets the writer and release controls. A back-forward cache restore also starts with an empty field and the initial release UI. There is no application recovery path after release, page navigation, or reload. Do not use Palinode as the only copy of text you need to keep.

## Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the dependency-free Node static server. Accepts `--host` and `--port` after `--`. |
| `npm start` | Start the same local server. |
| `npm test` | Run the Node test suite in `tests/*.test.mjs`, using the dependency-free browser harness. |
| `npm run check` | Check HTML IDs and references, local assets, required Palinode markup, and prohibited persistence API usage with `scripts/check.mjs`. |

`HOST` and `PORT` environment variables can also set the local server's listening address. Explicit `--host` and `--port` arguments take precedence.

The test and check commands are available locally and in the Pages workflow. No final passing totals or current rerun result are claimed here. See [development and testing](docs/development.md) for coverage boundaries and the manual review checklist.

## Project map

| Path | Responsibility |
| --- | --- |
| `index.html` | Complete page structure, working writer, release guide, FAQ, and source links |
| `app.js` | Character counting, release states, particle planning, Canvas 2D drawing, tab interaction, and navigation reset |
| `styles.css` | Page layout, components, responsive rules, and reduced motion styling |
| `tokens.css` | Hallmark color, typography, spacing, motion, and sizing tokens |
| `base.css` | Shared element styles, focus treatment, containers, and global reduced motion rules |
| `scripts/serve.mjs` | Dependency-free local static server |
| `scripts/check.mjs` | Static HTML, local asset, and persistence API checks |
| `tests/` | Node behavior tests, static-check tests, and the browser harness |
| `package.json` | Local server, behavior test, and static check commands |
| `.github/workflows/pages.yml` | Test, check, package, and deploy GitHub Pages with official Actions |
| `.nojekyll` | Disable Jekyll processing for the Pages artifact |
| `.hallmark/` | Local Hallmark working metadata, excluded from publication |
| `docs/` | Concept, architecture, development, accessibility, privacy, and deployment guides |
| `CONTRIBUTING.md` | Local contribution workflow and project constraints |
| `LICENSE` | MIT license |

## Documentation

- [Concept and design](docs/concept-and-design.md): the ritual, page structure, visual system, and Hallmark constraints.
- [Architecture and release lifecycle](docs/architecture.md): browser modules, state transitions, tab interaction, navigation reset, and cleanup.
- [Development and testing](docs/development.md): local commands, available validation, coverage boundaries, and manual checks.
- [Accessibility](docs/accessibility.md): semantics, keyboard behavior, reduced motion, and review requirements.
- [Privacy](docs/privacy.md): data lifetime, Google Fonts, disabled spellcheck, hosting, and browser boundaries.
- [GitHub Pages deployment](docs/deployment.md): the committed Actions workflow, artifact contents, enablement, and post-deployment checks.

## Deployment

The committed `.github/workflows/pages.yml` workflow runs the behavior tests and static checks, prepares a clean `_site` artifact containing the runtime files and `.nojekyll`, and deploys it through the official configure, upload, and deploy Pages actions. Verification runs for pushes to `main`, pull requests, and manual workflow dispatches. Deployment runs after verification for non-pull-request events.

There is no application build command and no generated assets to commit. The workflow packages the static files directly.

The intended Pages URL is [https://westsen2.github.io/palinode/](https://westsen2.github.io/palinode/). This documentation does not claim that the URL is live, deployed, or verified. Follow the [deployment guide](docs/deployment.md) and verify the actual deployment before sharing it as available.

## License

Palinode is available under the [MIT license](LICENSE), copyright 2026 Palinode contributors.
