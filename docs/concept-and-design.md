# Concept and design

## The ritual

Palinode is a place to write a thought and let it go. It treats deletion as the main action rather than as an editing detail.

The ritual has three states:

1. **Write**: the thought is editable and visible in the textarea.
2. **Release**: with standard motion, its letters drift and fade on Canvas 2D for 3.2 seconds.
3. **Gone**: the field, released text, and temporary particle plan are cleared.

The 280 UTF-16 code unit limit keeps the interaction brief. The limit refers to JavaScript string length and the textarea's `maxlength`, not a count of visible graphemes. Some symbols therefore count as more than one character.

Palinode deliberately provides no history, undo, account, or recovery. Navigation and cached page restoration reset the writer rather than restore a draft. It is not a journal, note-taking tool, or promise of secure erasure from every part of a device. Its scope is the application state described in [the architecture guide](architecture.md) and [the privacy notes](privacy.md).

## Page narrative

The full page supports the ritual without hiding it behind a product demonstration:

- The Stage hero contains the working writer and its release control.
- The three-state tab switcher explains Write, Release, and Gone separately from the live writer.
- The Release tab presents a still frame built from actual letter-level spans grouped into words. CSS gives individual letters different offsets and opacity.
- Before and after panels contrast an editable sentence with an empty result.
- The requirements section states the runtime, visual, data, network, and motion needs.
- Native FAQ disclosures answer practical questions without requiring JavaScript to expand them.
- The source section shows the real cleanup assignments and links to the public repository.
- The footer repeats the source, privacy, and license paths.

The documentation page and the product are the same page. Examples do not replace the working interaction. The Release still frame explains the letter-level visual without starting a second animation.

## Hallmark direction

The design uses Hallmark v2.0.0 with the atmospheric genre, Midnight theme, Conversational FAQ shape, and Stage hero. The atmosphere comes from dark surfaces, cool color, scale, space, and the letter release itself. It does not depend on photographs or stock imagery.

The working writer is the main visual. The release guide and cleanup excerpt explain the same idea at different levels: what the person experiences, and what the source actually clears.

## Visual system

`tokens.css` defines the shared design decisions:

- A dark, cool palette built with OKLCH color values.
- Light ink, restrained secondary text, visible focus color, and a cool accent.
- Fluid display and section type, with a compact set of body sizes.
- A spacing scale and responsive gutters.
- Square corners and hairline rules.
- Short interface transitions and a separate 3.2 second release duration in JavaScript.

Mona Sans is requested from Google Fonts with selected width and weight axes. The CSS fallback stack is `ui-sans-serif`, `system-ui`, and `sans-serif`. No local Mona Sans font file is bundled. The fallback uses fonts already available through the browser or operating system.

`base.css` supplies global element behavior, focus outlines, containers, hidden-state handling, and reduced motion rules. `styles.css` owns page composition and component rules. `styles.css` imports both files.

## Motion and restraint

The letter animation is the signature action. Particle paths use deterministic calculations from character and line positions rather than a remote service or animation library. Each non-whitespace character receives a position, drift, sway, angle, and delay.

Reduced motion is not a shorter version of the same animation. It ends the release immediately and reaches the same cleared state. Changing the preference during a release also finishes cleanup.

The interface avoids streaks, counts of past releases, prompts to return, and other retention patterns. Those would work against the idea of letting go.

## Content principles

Use short, direct language. The helper below the writer states the `Ctrl+Enter` or `Cmd+Enter` shortcut in plain text. Describe the privacy boundary precisely: spellcheck is disabled in the textarea markup, but external software and hosting metadata remain outside the application's control. Do not promise absolute anonymity.

Keep the cleanup code excerpt synchronized with `app.js`. Do not add fictional users, usage numbers, testimonials, compatibility claims, test totals, or deployment claims to make the page feel more established.

The design should remain small enough to inspect. New visual work should support writing, release, explanation, or source review rather than add another product layer.
