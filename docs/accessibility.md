# Accessibility

Palinode's accessibility goal is to make writing, releasing, and understanding the result available without relying on animation, color, or a pointer. This document describes implementation features and review requirements. It is not a WCAG conformance statement, an audit result, or a claim of universal screen reader compatibility.

## Structure and navigation

The page declares English as its language and uses semantic landmarks and headings. A skip link moves keyboard users to the main content. The main navigation has an accessible label, and repeated wordmark links have specific accessible names.

The source links and FAQ use ordinary links and native controls. The FAQ uses `details` and `summary`, so its disclosures do not depend on a custom JavaScript widget.

Global and component rules provide visible `:focus-visible` outlines. Any style change must preserve a visible focus indicator against the Midnight palette and must not remove outlines without a replacement.

## Writer and status messages

The textarea has a persistent `label`, a `maxlength` of 280, required-field semantics, and help text connected through `aria-describedby`. Its default helper text is `Command or Control + Enter also releases.`

The character count uses `aria-live="off"` so ordinary typing does not cause continuous announcements. The separate help region uses `aria-live="polite"` for release instructions, validation errors, and the final confirmation. The count remains available for review without making every keystroke a live announcement.

Invalid blank or whitespace-only input sets `aria-invalid="true"` and an explanatory message. Correcting the input clears the error state. The visual error color is accompanied by text.

The release button is disabled and marked busy during the animation. The textarea becomes read-only and busy rather than disappearing from the interaction model. After completion, busy states are removed, the control is enabled, and the help text says that the words are gone.

The release shortcut is `Ctrl+Enter` or `Cmd+Enter`. It supplements the button rather than replacing keyboard activation of the button. The shortcut is described in the persistent helper text rather than available only through documentation.

## Navigation and restored pages

Every `pagehide` event resets the writer and release UI. A `pageshow` event with `event.persisted` set to true runs the same reset after a back-forward cache restoration.

The reset clears the text and transient drawing state and restores the initial editing interface. This includes the default shortcut helper, a zero character count, hidden Clear and canvas elements, an enabled Release a thought button, and removal of stale busy, invalid, and releasing states. A restored page therefore does not resume a stale animation or expose the previous thought.

## Canvas alternative

The canvas has `role="img"` and an accessible label describing words separating into letters and disappearing. It is hidden until release and does not accept pointer input.

The animation is a visual expression of the release, not the only source of the result. The help region provides a textual confirmation. Reduced motion produces the same final state without drawing the moving letters.

## Three-state release guide

The Write, Release, and Gone guide is separate from the live writer. Its markup uses a labelled `tablist`, tabs with `aria-selected` and `aria-controls`, and panels labelled by their tabs. The Release panel's still frame uses actual letter-level spans inside a release fragment carrying an `aria-label` that describes the separation.

The source markup leaves all three panels available before JavaScript runs. During initialization, `app.js` selects Write, sets its `tabIndex` to 0, sets the other tabs to -1, and hides the two non-selected panels.

The implemented interaction model is:

- Clicking a tab selects it.
- ArrowRight selects the next tab, wrapping from Gone to Write.
- ArrowLeft selects the previous tab, wrapping from Write to Gone.
- Home selects Write, and End selects Gone.
- Handled arrow, Home, and End keys prevent their default action and move focus to the newly selected tab.
- Every selection synchronizes `aria-selected`, roving `tabIndex`, and each panel's `hidden` property.
- Only the selected tab remains in the normal Tab sequence.
- Enter and Space retain the native button activation behavior of a focused tab.

Focus, selection, tab order, and visible content are updated together for keyboard navigation. Manual review remains necessary after related changes because ARIA attributes alone do not prove the interaction works.

## Reduced motion

`app.js` checks `prefers-reduced-motion: reduce` before creating particles. If the preference is active, it finishes the release immediately.

A media query change listener also finishes an active release when reduced motion becomes enabled. This avoids making someone wait through an animation after their preference changes.

CSS reduces global animation and transition durations under reduced motion. These CSS rules do not replace the JavaScript cleanup path. Both must remain in place.

## Responsive and readable presentation

The layout uses responsive grids, fluid typography, and narrower gutters at smaller viewports. Headings wrap, the release guide can scroll its tab row, and comparison and source sections collapse to fewer columns.

Responsiveness in the stylesheet is not proof of every viewport or zoom combination. Review text resizing, long words, maximum-length input, 200 percent and 400 percent browser zoom, and narrow screens after layout changes.

Do not introduce fixed text heights, clipped focus rings, or controls whose accessible names differ unexpectedly from their visible labels.

## Manual accessibility review

Use the following as a review plan, not as completed results:

1. Navigate the entire page with a keyboard, starting with the skip link.
2. Confirm that all buttons, tabs, disclosures, the textarea, and links are reachable and operable.
3. Check that focus remains visible in every section and is not hidden by the sticky header.
4. Check accessible names and roles with browser accessibility tools.
5. Exercise empty input, whitespace-only input, Clear, a standard release, and another thought.
6. Verify that status messages are announced in a useful order without making the character count noisy.
7. Click each tab, then use ArrowLeft, ArrowRight, Home, and End. Confirm focus, selection, roving `tabindex`, and the visible panel each time.
8. Verify wrapping from first to last and last to first, plus Enter and Space activation through the native buttons.
9. Test reduced motion before release and change it during release.
10. Navigate away and restore the page through the back-forward cache where available. Check the reset writer and release states.
11. Review zoom, text spacing, narrow layouts, and high contrast or forced color settings where available.
12. Check that the page remains understandable when Google Fonts is unavailable and system fonts are used.

Report the browser, operating system, assistive technology, and exact checks performed. If a combination was not tested, leave it unclaimed.

## Spellcheck and external software

The textarea markup explicitly sets `spellcheck="false"`. Palinode therefore disables the element's standard browser spellcheck setting rather than relying on a browser default.

This page-level setting does not control browser extensions, accessibility software, device management tools, or other external software. Their behavior remains outside Palinode's control and requires separate review where relevant. See [the privacy notes](privacy.md).

Accessibility changes must not add analytics, session recording, or transmission of thought text as a substitute for direct testing.
