import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const appSource = readFileSync(new URL('../../app.js', import.meta.url), 'utf8');

class FakeClassList {
  #classes = new Set();

  add(...names) {
    for (const name of names) this.#classes.add(name);
  }

  remove(...names) {
    for (const name of names) this.#classes.delete(name);
  }

  toggle(name, force) {
    if (force === true) {
      this.#classes.add(name);
      return true;
    }
    if (force === false) {
      this.#classes.delete(name);
      return false;
    }
    if (this.#classes.has(name)) {
      this.#classes.delete(name);
      return false;
    }
    this.#classes.add(name);
    return true;
  }

  contains(name) {
    return this.#classes.has(name);
  }
}

class FakeElement {
  constructor(document, id, options = {}) {
    this.ownerDocument = document;
    this.id = id;
    this.value = '';
    this.textContent = '';
    this.hidden = false;
    this.disabled = false;
    this.readOnly = false;
    this.tabIndex = 0;
    this.attributes = new Map();
    this.listeners = new Map();
    this.classList = new FakeClassList();
    Object.assign(this, options);
  }

  addEventListener(type, listener) {
    if (!this.listeners.has(type)) this.listeners.set(type, []);
    this.listeners.get(type).push(listener);
  }

  dispatch(type, init = {}) {
    const event = {
      type,
      defaultPrevented: false,
      preventDefault() {
        this.defaultPrevented = true;
      },
      ...init,
      target: this,
      currentTarget: this
    };
    for (const listener of this.listeners.get(type) || []) listener.call(this, event);
    return event;
  }

  focus() {
    if (this.ownerDocument.activeElement === this) return;
    const previous = this.ownerDocument.activeElement;
    this.ownerDocument.activeElement = this;
    if (previous) previous.dispatch('blur');
    this.dispatch('focus');
  }

  click() {
    if (this.disabled) return null;
    this.focus();
    return this.dispatch('click');
  }

  setAttribute(name, value) {
    const normalized = name.toLowerCase();
    this.attributes.set(normalized, String(value));
    if (normalized === 'tabindex') this.tabIndex = Number(value);
  }

  getAttribute(name) {
    return this.attributes.get(name.toLowerCase()) ?? null;
  }

  removeAttribute(name) {
    this.attributes.delete(name.toLowerCase());
  }

  querySelectorAll(selector) {
    if (selector === '[role="tab"]') {
      return this.tabs.filter((tab) => tab.getAttribute('role') === 'tab');
    }
    throw new Error(`Unsupported element selector: ${selector}`);
  }
}

class FakeCanvasContext {
  constructor() {
    this.calls = {
      clearRect: [],
      fillText: [],
      setTransform: []
    };
    this.font = '';
    this.fillStyle = '';
    this.textBaseline = '';
    this.globalAlpha = 1;
  }

  measureText(text) {
    return { width: Array.from(String(text)).length * 8 };
  }

  setTransform(...args) {
    this.calls.setTransform.push(args);
  }

  clearRect(...args) {
    this.calls.clearRect.push(args);
  }

  fillText(...args) {
    this.calls.fillText.push(args);
  }

  save() {}
  restore() {}
  translate() {}
  rotate() {}
}

class FakeCanvas extends FakeElement {
  constructor(document, id) {
    super(document, id, { hidden: true });
    this.width = 300;
    this.height = 150;
    this.context = new FakeCanvasContext();
  }

  getContext(type) {
    if (type !== '2d') throw new Error(`Unsupported canvas context: ${type}`);
    return this.context;
  }

  getBoundingClientRect() {
    return { width: 640, height: 320, top: 0, left: 0, right: 640, bottom: 320 };
  }
}

class FakeDocument {
  constructor() {
    this.elements = new Map();
    this.switchers = [];
    this.activeElement = null;
  }

  register(element) {
    this.elements.set(element.id, element);
    return element;
  }

  getElementById(id) {
    return this.elements.get(id) || null;
  }

  querySelectorAll(selector) {
    if (selector === '[data-switch]') return this.switchers;
    throw new Error(`Unsupported document selector: ${selector}`);
  }
}

function makeDocument() {
  const document = new FakeDocument();
  const body = new FakeElement(document, 'body');
  document.activeElement = body;

  const button = document.register(new FakeElement(document, 'release-button', {
    disabled: true,
    textContent: 'Release a thought'
  }));
  const clearButton = document.register(new FakeElement(document, 'clear-button', {
    hidden: true,
    textContent: 'Clear'
  }));
  const writer = document.register(new FakeElement(document, 'writer'));
  const thought = document.register(new FakeElement(document, 'thought'));
  const help = document.register(new FakeElement(document, 'writer-help', {
    textContent: 'Command or Control + Enter also releases.'
  }));
  const count = document.register(new FakeElement(document, 'character-count', {
    textContent: '0 / 280'
  }));
  const canvas = document.register(new FakeCanvas(document, 'release-canvas'));

  const tabs = ['write', 'release', 'gone'].map((name, index) => {
    const tab = document.register(new FakeElement(document, `tab-${name}`, {
      textContent: name[0].toUpperCase() + name.slice(1)
    }));
    tab.setAttribute('role', 'tab');
    tab.setAttribute('aria-controls', `panel-${name}`);
    tab.setAttribute('aria-selected', String(index === 0));
    tab.tabIndex = index === 0 ? 0 : -1;
    return tab;
  });
  const panels = ['write', 'release', 'gone'].map((name) => {
    const panel = document.register(new FakeElement(document, `panel-${name}`));
    panel.setAttribute('role', 'tabpanel');
    return panel;
  });
  const switcher = new FakeElement(document, 'ritual-switch');
  switcher.tabs = tabs;
  document.switchers.push(switcher);

  return { document, body, button, clearButton, writer, thought, help, count, canvas, tabs, panels };
}

export function createBrowserHarness({ reducedMotion = false } = {}) {
  const dom = makeDocument();
  let motionMatches = reducedMotion;
  let now = 0;
  let nextFrameId = 1;
  const frames = new Map();
  const motionListeners = [];
  const windowListeners = new Map();

  const motionQuery = {
    get matches() {
      return motionMatches;
    },
    addEventListener(type, listener) {
      if (type === 'change') motionListeners.push(listener);
    }
  };

  const window = {
    devicePixelRatio: 1,
    matchMedia(query) {
      if (query !== '(prefers-reduced-motion: reduce)') {
        throw new Error(`Unexpected media query: ${query}`);
      }
      return motionQuery;
    },
    addEventListener(type, listener) {
      if (!windowListeners.has(type)) windowListeners.set(type, []);
      windowListeners.get(type).push(listener);
    }
  };

  function requestAnimationFrame(callback) {
    const id = nextFrameId;
    nextFrameId += 1;
    frames.set(id, callback);
    return id;
  }

  function cancelAnimationFrame(id) {
    frames.delete(id);
  }

  const computedStyle = {
    paddingLeft: '24px',
    paddingRight: '24px',
    paddingTop: '20px',
    paddingBottom: '20px',
    fontSize: '24px',
    fontWeight: '400',
    fontFamily: 'sans-serif',
    color: 'rgb(0, 0, 0)'
  };

  const sandbox = {
    window,
    document: dom.document,
    performance: { now: () => now },
    requestAnimationFrame,
    cancelAnimationFrame,
    getComputedStyle: () => ({ ...computedStyle })
  };
  vm.createContext(sandbox);
  vm.runInContext(appSource, sandbox, { filename: 'app.js' });

  return {
    ...dom,
    context: dom.canvas.context,
    get pendingFrames() {
      return frames.size;
    },
    get now() {
      return now;
    },
    get reducedMotion() {
      return motionMatches;
    },
    runNextFrame(timestamp = now) {
      const next = frames.entries().next();
      if (next.done) throw new Error('No animation frame is pending');
      const [id, callback] = next.value;
      frames.delete(id);
      now = timestamp;
      callback(timestamp);
    },
    setReducedMotion(matches) {
      motionMatches = matches;
      for (const listener of motionListeners) listener({ type: 'change' });
    },
    dispatchWindow(type, init = {}) {
      for (const listener of windowListeners.get(type) || []) listener({ type, ...init });
    }
  };
}
