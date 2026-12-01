(() => {
  'use strict';

  const button = document.getElementById('release-button');
  const clearButton = document.getElementById('clear-button');
  const writer = document.getElementById('writer');
  const thought = document.getElementById('thought');
  const help = document.getElementById('writer-help');
  const count = document.getElementById('character-count');
  const canvas = document.getElementById('release-canvas');

  if (!button || !clearButton || !writer || !thought || !help || !count || !canvas) return;

  const context = canvas.getContext('2d');
  const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  const defaultHelp = 'Command or Control + Enter also releases.';
  const duration = 3200;
  let phase = 'editing';
  let particles = [];
  let releasedText = '';
  let frame = 0;

  button.disabled = false;

  function updateCount() {
    count.textContent = `${thought.value.length} / 280`;
    clearButton.hidden = thought.value.length === 0 || phase !== 'editing';
  }

  function setHelp(message, isError = false) {
    help.textContent = message;
    help.classList.toggle('is-error', isError);
    thought.setAttribute('aria-invalid', String(isError));
  }

  function clearInput() {
    thought.value = '';
    thought.removeAttribute('aria-invalid');
    setHelp(defaultHelp);
    updateCount();
    thought.focus();
  }

  function fitLines(text, ctx, maxWidth) {
    const lines = [];
    for (const paragraph of text.split('\n')) {
      if (!paragraph) {
        lines.push('');
        continue;
      }
      let line = '';
      for (const word of paragraph.split(/(\s+)/)) {
        const candidate = line + word;
        if (line && ctx.measureText(candidate).width > maxWidth) {
          lines.push(line.trimEnd());
          line = word.trimStart();
        } else {
          line = candidate;
        }
        while (ctx.measureText(line).width > maxWidth) {
          let cut = line.length - 1;
          while (cut > 1 && ctx.measureText(line.slice(0, cut)).width > maxWidth) cut -= 1;
          lines.push(line.slice(0, cut));
          line = line.slice(cut);
        }
      }
      lines.push(line.trimEnd());
    }
    return lines;
  }

  function makeParticles(text) {
    const rect = canvas.getBoundingClientRect();
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.max(1, Math.round(rect.width * ratio));
    canvas.height = Math.max(1, Math.round(rect.height * ratio));
    context.setTransform(ratio, 0, 0, ratio, 0, 0);

    const style = getComputedStyle(thought);
    const maxWidth = rect.width - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
    const maxHeight = rect.height - parseFloat(style.paddingTop) - parseFloat(style.paddingBottom);
    let fontSize = parseFloat(style.fontSize);
    let lineHeight = fontSize * 1.5;
    let lines = [];

    for (let attempt = 0; attempt < 8; attempt += 1) {
      context.font = `${style.fontWeight} ${fontSize}px ${style.fontFamily}`;
      lines = fitLines(text, context, maxWidth);
      lineHeight = fontSize * 1.5;
      if (lines.length * lineHeight <= maxHeight) break;
      fontSize = Math.max(16, fontSize - 2);
      if (fontSize === 16) break;
    }

    context.fillStyle = style.color;
    context.textBaseline = 'alphabetic';
    const startX = parseFloat(style.paddingLeft);
    const startY = parseFloat(style.paddingTop) + fontSize;
    const nextParticles = [];

    lines.forEach((line, lineIndex) => {
      let x = startX;
      Array.from(line).forEach((character, characterIndex) => {
        const width = context.measureText(character).width;
        if (/\S/.test(character)) {
          const seed = (lineIndex + 1) * 31.7 + characterIndex * 17.3 + character.codePointAt(0);
          nextParticles.push({
            character,
            x,
            y: startY + lineIndex * lineHeight,
            driftX: Math.sin(seed) * 54,
            driftY: -70 - Math.cos(seed * 0.7) * 60,
            sway: 18 + (Math.sin(seed * 1.3) + 1) * 14,
            angle: Math.sin(seed * 0.37) * 0.5,
            delay: (characterIndex % 9) * 0.012
          });
        }
        x += width;
      });
    });
    return nextParticles;
  }

  function finishRelease() {
    cancelAnimationFrame(frame);
    context.clearRect(0, 0, canvas.width, canvas.height);
    canvas.hidden = true;
    particles = [];
    releasedText = '';
    thought.value = '';
    thought.readOnly = false;
    thought.removeAttribute('aria-busy');
    writer.classList.remove('is-releasing');
    button.disabled = false;
    button.setAttribute('aria-busy', 'false');
    button.textContent = 'Write another thought';
    phase = 'released';
    setHelp('The words are gone. Nothing was stored.');
    updateCount();
  }

  function drawRelease(startedAt) {
    const elapsed = performance.now() - startedAt;
    const progress = Math.min(1, elapsed / duration);
    const rect = canvas.getBoundingClientRect();
    context.clearRect(0, 0, rect.width, rect.height);

    for (const particle of particles) {
      const local = Math.max(0, Math.min(1, (progress - particle.delay) / (1 - particle.delay)));
      const eased = 1 - Math.pow(1 - local, 3);
      const x = particle.x + particle.driftX * eased + Math.sin(local * 5 + particle.angle) * particle.sway * local;
      const y = particle.y + particle.driftY * eased - 36 * local * local;
      context.save();
      context.globalAlpha = 1 - local;
      context.translate(x, y);
      context.rotate(particle.angle * local);
      context.fillText(particle.character, 0, 0);
      context.restore();
    }

    if (progress < 1 && !motionQuery.matches) {
      frame = requestAnimationFrame(() => drawRelease(startedAt));
    } else {
      finishRelease();
    }
  }

  function release() {
    if (phase === 'released') {
      phase = 'editing';
      button.textContent = 'Release a thought';
      setHelp(defaultHelp);
      updateCount();
      thought.focus();
      return;
    }
    if (phase !== 'editing') return;

    releasedText = thought.value.trim();
    if (!releasedText) {
      setHelp('Write a sentence before you let it go.', true);
      thought.focus();
      return;
    }

    phase = 'releasing';
    button.disabled = true;
    button.setAttribute('aria-busy', 'true');
    button.textContent = 'Releasing';
    thought.readOnly = true;
    thought.setAttribute('aria-busy', 'true');
    clearButton.hidden = true;
    setHelp('Releasing…');
    writer.classList.add('is-releasing');
    canvas.hidden = false;

    if (motionQuery.matches) {
      finishRelease();
      return;
    }

    particles = makeParticles(releasedText);
    frame = requestAnimationFrame((startedAt) => drawRelease(startedAt));
  }

  button.addEventListener('click', release);
  clearButton.addEventListener('click', clearInput);
  thought.addEventListener('input', () => {
    if (phase === 'released') {
      phase = 'editing';
      button.textContent = 'Release a thought';
      setHelp(defaultHelp);
    }
    if (thought.getAttribute('aria-invalid') === 'true') setHelp(defaultHelp);
    updateCount();
  });
  thought.addEventListener('blur', () => {
    if (thought.value.length > 0 && !thought.value.trim()) {
      setHelp('Spaces alone cannot make a release. Add a word first.', true);
    }
  });
  thought.addEventListener('keydown', (event) => {
    if ((event.metaKey || event.ctrlKey) && event.key === 'Enter') {
      event.preventDefault();
      release();
    }
  });
  motionQuery.addEventListener('change', () => {
    if (motionQuery.matches && phase === 'releasing') finishRelease();
  });
  function resetAfterNavigation() {
    cancelAnimationFrame(frame);
    context.clearRect(0, 0, canvas.width, canvas.height);
    canvas.hidden = true;
    releasedText = '';
    particles = [];
    thought.value = '';
    thought.readOnly = false;
    thought.removeAttribute('aria-busy');
    thought.removeAttribute('aria-invalid');
    writer.classList.remove('is-releasing');
    button.disabled = false;
    button.setAttribute('aria-busy', 'false');
    button.textContent = 'Release a thought';
    phase = 'editing';
    setHelp(defaultHelp);
    updateCount();
  }

  window.addEventListener('pagehide', resetAfterNavigation);
  window.addEventListener('pageshow', (event) => {
    if (event.persisted) resetAfterNavigation();
  });

  document.querySelectorAll('[data-switch]').forEach((switcher) => {
    const tabs = Array.from(switcher.querySelectorAll('[role="tab"]'));
    const panels = tabs.map((tab) => document.getElementById(tab.getAttribute('aria-controls')));

    function selectTab(index, moveFocus = false) {
      tabs.forEach((tab, tabIndex) => {
        const selected = tabIndex === index;
        tab.setAttribute('aria-selected', String(selected));
        tab.tabIndex = selected ? 0 : -1;
        if (panels[tabIndex]) panels[tabIndex].hidden = !selected;
      });
      if (moveFocus) tabs[index].focus();
    }

    tabs.forEach((tab, index) => {
      tab.addEventListener('click', () => selectTab(index));
      tab.addEventListener('keydown', (event) => {
        let next = index;
        if (event.key === 'ArrowRight') next = (index + 1) % tabs.length;
        else if (event.key === 'ArrowLeft') next = (index - 1 + tabs.length) % tabs.length;
        else if (event.key === 'Home') next = 0;
        else if (event.key === 'End') next = tabs.length - 1;
        else return;
        event.preventDefault();
        selectTab(next, true);
      });
    });

    selectTab(0);
  });
})();
