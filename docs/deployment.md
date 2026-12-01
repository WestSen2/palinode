# GitHub Pages deployment

Palinode is a static site with no application build step, server-side application, environment secrets, or runtime npm dependencies. Deployment is defined in the committed [`.github/workflows/pages.yml`](../.github/workflows/pages.yml) workflow, named **Test and deploy GitHub Pages**.

The source repository is intended to be public at [https://github.com/WestSen2/palinode](https://github.com/WestSen2/palinode). The intended GitHub Pages URL is [https://westsen2.github.io/palinode/](https://westsen2.github.io/palinode/).

This guide does not claim that either the public repository or Pages site is currently live, reachable, or verified. It also does not claim final passing test totals or a completed validation rerun.

## Workflow triggers

| Trigger | Verification | Build and deployment |
| --- | --- | --- |
| Push to `main` | Runs | Runs after verification succeeds |
| Pull request | Runs | Skipped |
| Manual `workflow_dispatch` | Runs | Runs after verification succeeds |

The `build` and `deploy` jobs both have `if: github.event_name != 'pull_request'`. The job chain is `verify`, then `build`, then `deploy`, with each later job declaring its dependency through `needs`.

The workflow requests `contents: read` at the top level. The `build` job retains that permission and adds `pages: write` and `id-token: write`. The `deploy` job grants only `pages: write` and `id-token: write`. The `pages` concurrency group cancels an in-progress run when a newer run takes its place.

## What the workflow runs

### 1. Verify

The `verify` job uses `ubuntu-latest` and these official setup actions:

1. `actions/checkout@v4` checks out the repository.
2. `actions/setup-node@v4` installs Node 22.
3. `npm test` runs the behavior and static-check tests.
4. `npm run check` runs the static project checks.

No dependency installation or application build command is needed.

### 2. Build the static artifact

For non-pull-request events, the `build` job checks out the repository again and runs `actions/configure-pages@v5` with:

```yaml
with:
  enablement: true
```

It then creates a new `_site` directory on the runner and copies only these files:

```text
index.html
styles.css
tokens.css
base.css
app.js
.nojekyll
```

Finally, `actions/upload-pages-artifact@v3` uploads `_site` as the Pages artifact.

The artifact is clean and explicit. Documentation, tests, development scripts, package metadata, workflow files, and Hallmark metadata are not copied into it. `_site` is created during the workflow and is not a generated directory to commit.

`.nojekyll` is included so GitHub Pages serves the static artifact without Jekyll processing.

### 3. Deploy

The `deploy` job runs `actions/deploy-pages@v4`. It uses the `github-pages` environment and exposes the action's `page_url` output as the environment URL.

Use the URL reported by the actual deployment when verifying publication. The intended project URL alone is not evidence that a deployment exists or has succeeded.

## First publication and Pages enablement

Start by pushing the workflow and runtime files to `main`, or run the workflow manually through **Actions**. The `enablement: true` input asks `configure-pages` to enable Pages when the workflow token and repository settings permit it.

If automatic enablement cannot complete because token permissions or repository settings require manual setup, use this one-time fallback:

1. Open the repository's **Settings**.
2. Open **Pages**.
3. Under **Build and deployment**, set **Source** to **GitHub Actions**.
4. Save the setting if GitHub presents a save action.
5. Return to **Actions** and rerun the workflow, or start it with `workflow_dispatch`.

Do not select **Deploy from a branch** for this setup. The committed workflow supplies a prepared artifact instead of publishing the repository root.

After the one-time setup, pushes to `main` and manual workflow dispatches use the same verify, build, and deploy path. Pull requests continue to run verification without deployment.

## Project paths and runtime files

The page uses relative application paths:

- `./styles.css` from `index.html`.
- `./app.js` from `index.html`.
- `./tokens.css` and `./base.css` from `styles.css`.

These paths allow the site to be served under `/palinode/` without a framework base-path setting. No single-page application routing or rewrite rule is needed.

All five visible runtime files must remain in the artifact copy step. If a new runtime asset is introduced, add it to that step in the same change. `scripts/serve.mjs` is only the local development server and is not used by GitHub Pages.

## Font and privacy behavior after deployment

The page requests Mona Sans from Google Fonts and connects to Google Fonts domains. These are third-party requests made by the deployed page. The application does not include thought text in them.

If Google Fonts is unavailable or blocked, the system sans-serif fallback remains available. No font build or self-hosting step is part of the current project.

The textarea sets `spellcheck="false"`, but extensions and other browser or device software remain outside the application's control. GitHub Pages also handles static file requests and can maintain operational logs under its own policies. Palinode's lack of an application backend or analytics does not remove hosting-level request metadata. Read [the privacy notes](privacy.md) for the full boundary.

## Post-deployment verification

Complete these checks before describing the site as deployed or available. This is a checklist, not a report that the checks have already passed.

### Workflow, availability, and assets

- Confirm that the actual `verify`, `build`, and `deploy` jobs completed successfully for the intended commit.
- Open the URL reported by the deployment and confirm that it serves the Palinode page over HTTPS.
- Confirm that the stylesheet imports and `app.js` load from the `/palinode/` path.
- Confirm that there are no unexpected `404` responses for application files.
- Confirm that `.nojekyll` is present in the uploaded artifact.
- Check that source, privacy, and license links resolve to the intended public repository files.

### Ritual behavior

- Write, clear, and release a thought.
- Confirm the 280 UTF-16 code unit limit and blank-input validation.
- Confirm the 3.2 second standard animation and the final empty field.
- Confirm immediate cleanup with reduced motion enabled.
- Change to reduced motion during release and confirm immediate cleanup.
- Navigate away and restore the page through the back-forward cache where available. Confirm the full empty, initial writer state rather than a restored thought or stale release state.

### Accessibility and layout

- Check keyboard navigation, visible focus, the release controls, and native FAQ disclosures.
- Click each three-state tab and check ArrowLeft, ArrowRight, Home, and End. Confirm focus, selection, roving `tabindex`, and panel visibility remain synchronized.
- Review status text and accessible states with available browser accessibility tools.
- Check a narrow viewport and browser text zoom.
- Block Google Fonts and check the system font fallback.

### Data and network behavior

- Inspect page load and release requests. Expect same-origin application assets and Google Fonts traffic, without thought text added by application code.
- Inspect application storage and cookies. Palinode should not create them.
- Confirm that the deployed textarea retains `spellcheck="false"`. Review extensions and other external software separately.
- Do not use real sensitive text for deployment testing.

## Updating the site

A push to `main` triggers verification and, after successful preceding jobs, a new deployment. A manual workflow dispatch follows the same non-pull-request deployment path. Pull requests do not deploy.

Recheck the status and commit associated with each Actions run rather than assuming the public files have changed. For any change to external resources, storage, thought handling, or release cleanup, update the documentation and repeat the privacy checks. Do not introduce a live deployment claim into the README until the actual URL has been verified.
