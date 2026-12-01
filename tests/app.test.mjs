import assert from 'node:assert/strict';
import test from 'node:test';
import { createBrowserHarness } from './helpers/browser-harness.mjs';

const DEFAULT_HELP = 'Command or Control + Enter also releases.';
const RELEASED_HELP = 'The words are gone. Nothing was stored.';

function enterText(harness, value) {
  harness.thought.value = value;
  harness.thought.dispatch('input');
}

function finishNormalRelease(harness) {
  assert.equal(harness.pendingFrames, 1, 'release should have one animation frame queued');
  const startedAt = harness.now;
  harness.runNextFrame(startedAt);
  assert.equal(harness.pendingFrames, 1, 'an unfinished release should request another frame');
  harness.runNextFrame(startedAt + 3200);
  assert.equal(harness.pendingFrames, 0, 'completion should leave no animation frame queued');
}

function assertFinishedRelease(harness) {
  assert.equal(harness.thought.value, '');
  assert.equal(harness.thought.readOnly, false);
  assert.equal(harness.thought.getAttribute('aria-busy'), null);
  assert.equal(harness.thought.getAttribute('aria-invalid'), 'false');
  assert.equal(harness.writer.classList.contains('is-releasing'), false);
  assert.equal(harness.button.disabled, false);
  assert.equal(harness.button.getAttribute('aria-busy'), 'false');
  assert.equal(harness.button.textContent, 'Write another thought');
  assert.equal(harness.help.textContent, RELEASED_HELP);
  assert.equal(harness.help.classList.contains('is-error'), false);
  assert.equal(harness.count.textContent, '0 / 280');
  assert.equal(harness.clearButton.hidden, true);
  assert.equal(harness.canvas.hidden, true);
  assert.equal(harness.pendingFrames, 0);
}

function assertCleanEditing(harness) {
  assert.equal(harness.thought.value, "");
  assert.equal(harness.thought.readOnly, false);
  assert.equal(harness.thought.getAttribute("aria-busy"), null);
  assert.equal(harness.thought.getAttribute("aria-invalid"), "false");
  assert.equal(harness.writer.classList.contains("is-releasing"), false);
  assert.equal(harness.button.disabled, false);
  assert.equal(harness.button.getAttribute("aria-busy"), "false");
  assert.equal(harness.button.textContent, "Release a thought");
  assert.equal(harness.help.textContent, DEFAULT_HELP);
  assert.equal(harness.help.classList.contains("is-error"), false);
  assert.equal(harness.count.textContent, "0 / 280");
  assert.equal(harness.clearButton.hidden, true);
  assert.equal(harness.canvas.hidden, true);
  assert.equal(harness.pendingFrames, 0);
}

for (const [name, type, eventInit] of [
  ["pagehide", "pagehide", {}],
  ["persisted pageshow", "pageshow", { persisted: true }]
]) {
  test(`${name} during editing restores a clean editing UI`, () => {
    const harness = createBrowserHarness();
    enterText(harness, "Draft before navigation");
    assert.equal(harness.clearButton.hidden, false);
    assert.notEqual(harness.count.textContent, "0 / 280");

    harness.dispatchWindow(type, eventInit);

    assertCleanEditing(harness);
  });

  test(`${name} mid-release cancels animation and restores a clean editing UI`, () => {
    const harness = createBrowserHarness();
    enterText(harness, "Release interrupted by navigation");
    harness.button.click();
    harness.runNextFrame(harness.now);
    assert.equal(harness.pendingFrames, 1);
    assert.equal(harness.canvas.hidden, false);
    assert.ok(harness.context.calls.fillText.length > 0);

    harness.dispatchWindow(type, eventInit);

    assertCleanEditing(harness);
  });
}

function assertTabState(harness, selectedIndex, focusedIndex = null) {
  harness.tabs.forEach((tab, index) => {
    const selected = index === selectedIndex;
    assert.equal(tab.getAttribute('aria-selected'), String(selected), `tab ${index} aria-selected`);
    assert.equal(tab.tabIndex, selected ? 0 : -1, `tab ${index} tabindex`);
    assert.equal(harness.panels[index].hidden, !selected, `panel ${index} hidden`);
  });
  if (focusedIndex !== null) {
    assert.equal(harness.document.activeElement, harness.tabs[focusedIndex], 'focused tab');
  }
}

for (const [name, value] of [
  ['empty', ''],
  ['whitespace-only', ' \n\t  ']
]) {
  test(`${name} release reports an error without clearing the text`, () => {
    const harness = createBrowserHarness();
    enterText(harness, value);
    const countBefore = harness.count.textContent;

    harness.button.click();

    assert.equal(harness.thought.value, value);
    assert.equal(harness.count.textContent, countBefore);
    assert.equal(harness.help.textContent, 'Write a sentence before you let it go.');
    assert.equal(harness.help.classList.contains('is-error'), true);
    assert.equal(harness.thought.getAttribute('aria-invalid'), 'true');
    assert.equal(harness.thought.readOnly, false);
    assert.equal(harness.button.disabled, false);
    assert.equal(harness.canvas.hidden, true);
    assert.equal(harness.pendingFrames, 0);
    assert.equal(harness.context.calls.fillText.length, 0);
  });
}

test('reduced-motion release clears text and temporary release UI immediately', () => {
  const harness = createBrowserHarness({ reducedMotion: true });
  enterText(harness, 'Let this go now.');

  harness.button.click();

  assertFinishedRelease(harness);
  assert.equal(harness.context.calls.fillText.length, 0, 'reduced motion should not draw particles');
  assert.equal(harness.context.calls.setTransform.length, 0, 'reduced motion should not build a particle plan');
  assert.deepEqual(harness.context.calls.clearRect.at(-1), [0, 0, 300, 150]);
});

test('normal release draws, completes at the duration, and clears', () => {
  const harness = createBrowserHarness();
  enterText(harness, 'A complete release');

  harness.button.click();

  assert.equal(harness.button.disabled, true);
  assert.equal(harness.button.getAttribute('aria-busy'), 'true');
  assert.equal(harness.thought.readOnly, true);
  assert.equal(harness.thought.getAttribute('aria-busy'), 'true');
  assert.equal(harness.thought.value, 'A complete release');
  assert.equal(harness.canvas.hidden, false);
  assert.equal(harness.clearButton.hidden, true);
  assert.equal(harness.writer.classList.contains('is-releasing'), true);

  const startedAt = harness.now;
  harness.runNextFrame(startedAt);
  assert.ok(harness.context.calls.fillText.length > 0, 'the release should draw characters');
  assert.equal(harness.thought.value, 'A complete release', 'text remains until the release completes');
  assert.equal(harness.canvas.hidden, false);

  harness.runNextFrame(startedAt + 3200);
  assertFinishedRelease(harness);
  assert.ok(harness.context.calls.clearRect.length >= 2, 'the canvas should be cleared during and after release');
});

test('typing after a completed release restores editing and the next click releases', () => {
  const harness = createBrowserHarness();
  enterText(harness, 'First thought');
  harness.button.click();
  finishNormalRelease(harness);
  assertFinishedRelease(harness);

  harness.thought.focus();
  enterText(harness, 'Second thought');

  assert.equal(harness.button.textContent, 'Release a thought');
  assert.equal(harness.help.textContent, DEFAULT_HELP);
  assert.equal(harness.thought.readOnly, false);
  assert.equal(harness.clearButton.hidden, false);
  assert.equal(harness.count.textContent, '14 / 280');

  harness.button.click();

  assert.equal(harness.button.disabled, true, 'the next click must start a release, not only reset the UI');
  assert.equal(harness.button.textContent, 'Releasing');
  assert.equal(harness.thought.readOnly, true);
  assert.equal(harness.thought.value, 'Second thought');
  assert.equal(harness.canvas.hidden, false);
  assert.equal(harness.pendingFrames, 1);

  finishNormalRelease(harness);
  assertFinishedRelease(harness);
});

test('Clear empties the field, resets feedback, and refocuses the textarea', () => {
  const harness = createBrowserHarness();
  enterText(harness, '   ');
  harness.thought.focus();
  harness.thought.dispatch('blur');
  assert.equal(harness.help.classList.contains('is-error'), true);
  assert.equal(harness.clearButton.hidden, false);

  harness.clearButton.click();

  assert.equal(harness.thought.value, '');
  assert.equal(harness.document.activeElement, harness.thought);
  assert.equal(harness.help.textContent, DEFAULT_HELP);
  assert.equal(harness.help.classList.contains('is-error'), false);
  assert.equal(harness.thought.getAttribute('aria-invalid'), 'false');
  assert.equal(harness.count.textContent, '0 / 280');
  assert.equal(harness.clearButton.hidden, true);
});

for (const modifier of ['metaKey', 'ctrlKey']) {
  test(`${modifier}+Enter prevents the default and triggers release`, () => {
    const harness = createBrowserHarness();
    enterText(harness, `Release with ${modifier}`);

    const event = harness.thought.dispatch('keydown', { key: 'Enter', [modifier]: true });

    assert.equal(event.defaultPrevented, true);
    assert.equal(harness.button.disabled, true);
    assert.equal(harness.button.textContent, 'Releasing');
    assert.equal(harness.thought.readOnly, true);
    assert.equal(harness.pendingFrames, 1);
    finishNormalRelease(harness);
    assertFinishedRelease(harness);
  });
}

test('tab clicks update selection, focus, tabindex, and panel visibility', () => {
  const harness = createBrowserHarness();
  assertTabState(harness, 0);

  harness.tabs[1].click();
  assertTabState(harness, 1, 1);

  harness.tabs[2].click();
  assertTabState(harness, 2, 2);

  harness.tabs[0].click();
  assertTabState(harness, 0, 0);
});

test('ArrowLeft, ArrowRight, Home, and End move selection and focus predictably', () => {
  const harness = createBrowserHarness();
  harness.tabs[0].focus();

  for (const [tabIndex, key, expected] of [
    [0, 'ArrowRight', 1],
    [1, 'ArrowRight', 2],
    [2, 'ArrowRight', 0],
    [0, 'ArrowLeft', 2],
    [2, 'ArrowLeft', 1],
    [1, 'Home', 0],
    [0, 'End', 2]
  ]) {
    const event = harness.tabs[tabIndex].dispatch('keydown', { key });
    assert.equal(event.defaultPrevented, true, `${key} should be handled`);
    assertTabState(harness, expected, expected);
  }
});

test('no-script markup initially leaves every tab panel available', async () => {
  const { readFileSync } = await import('node:fs');
  const { parseHtml } = await import('../scripts/check.mjs');
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const elements = parseHtml(html);

  for (const id of ['panel-write', 'panel-release', 'panel-gone']) {
    const panel = elements.find((element) => element.attrs.id === id);
    assert.ok(panel, `${id} should exist in the source markup`);
    assert.equal(panel.tag, 'section');
    assert.equal(panel.attrs.role, 'tabpanel');
    assert.equal(
      Object.hasOwn(panel.attrs, 'hidden'),
      false,
      `${id} must not be hidden before JavaScript runs`
    );
  }
});

test('HTML checks report duplicate IDs and each broken local ID reference', async () => {
  const { checkHtml } = await import('../scripts/check.mjs');
  const html = `
    <div id="duplicate"></div>
    <div id="duplicate" aria-controls="missing" aria-describedby="also-missing duplicate"></div>
    <label for="absent">Broken label</label>
    <label for="duplicate">Working label</label>
  `;

  const messages = checkHtml(html, new URL('../', import.meta.url).pathname).map((issue) => issue.message);
  assert.deepEqual(messages, [
    'Duplicate id "duplicate".',
    'aria-controls references missing id "missing".',
    'aria-describedby references missing id "also-missing".',
    'Label for references missing id "absent".'
  ]);
});

test('asset checks accept existing and external files but reject missing local files', async () => {
  const { checkHtml } = await import('../scripts/check.mjs');
  const html = `
    <script src="./app.js"></script>
    <link rel="stylesheet" href="./styles.css">
    <script src="https://example.com/external.js"></script>
    <img src="./missing-validation-asset.png">
    <script>const example = '<img src="./missing-inside-script-string.png">';</script>
  `;

  const messages = checkHtml(html, new URL('../', import.meta.url).pathname).map((issue) => issue.message);
  assert.deepEqual(messages, ['Missing local img asset "./missing-validation-asset.png".']);
});

test('persistence checks ignore comments, strings, templates, and regex text', async () => {
  const { findPersistenceApis } = await import('../scripts/check.mjs');
  const source = `
    // localStorage and indexedDB are intentionally not used.
    /* sessionStorage and document.cookie are also only documented here. */
    const message = "No localStorage, sessionStorage, indexedDB, or document.cookie.";
    const template = \`No caches.open or cookieStore.set either.\`;
    const pattern = /localStorage|sessionStorage/;
  `;

  assert.deepEqual(findPersistenceApis(source), []);
});

test('persistence checks locate real API usage in executable code', async () => {
  const { findPersistenceApis } = await import('../scripts/check.mjs');
  const source = `
    window.localStorage.setItem('thought', 'value');
    document.cookie = 'thought=value';
    indexedDB.open('thoughts');
  `;

  const issues = findPersistenceApis(source).sort((left, right) => left.line - right.line);
  assert.deepEqual(issues.map((issue) => issue.message), [
    'Forbidden persistence API: localStorage.',
    'Forbidden persistence API: document.cookie.',
    'Forbidden persistence API: indexedDB.'
  ]);
  assert.deepEqual(issues.map((issue) => issue.line), [2, 3, 4]);
});


test("Palinode markup checks reject enabled spellcheck and whole-word release spans", async () => {
  const { checkPalinodeMarkup } = await import("../scripts/check.mjs");
  const source = `
    <textarea id="thought" spellcheck="true"></textarea>
    <p class="release-fragment"><span>I</span><span>do</span></p>
  `;

  assert.deepEqual(checkPalinodeMarkup(source).map((issue) => issue.message), [
    "The #thought textarea must use spellcheck=\"false\".",
    "Release still frame must use .release-word direct children containing only single-character letter spans."
  ]);
});

test("Palinode markup checks accept disabled spellcheck and letter-level release words", async () => {
  const { checkPalinodeMarkup } = await import("../scripts/check.mjs");
  const source = `
    <textarea id="thought" spellcheck="false"></textarea>
    <p class="release-fragment">
      <span class="release-word"><span>d</span><span>o</span></span>
    </p>
  `;

  assert.deepEqual(checkPalinodeMarkup(source), []);
});
