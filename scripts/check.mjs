import { existsSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

const PROJECT_ROOT = fileURLToPath(new URL('../', import.meta.url));
const SCRIPT_PATH = fileURLToPath(import.meta.url);

function compareText(left, right) {
  if (left < right) return -1;
  if (left > right) return 1;
  return 0;
}

function locationAt(source, offset) {
  let line = 1;
  let lineStart = 0;
  for (let index = 0; index < offset; index += 1) {
    if (source[index] === '\n') {
      line += 1;
      lineStart = index + 1;
    }
  }
  return { line, column: offset - lineStart + 1 };
}

function diagnostic(file, source, offset, message) {
  return { file, ...locationAt(source, offset), message };
}

function isSpace(character) {
  return character !== undefined && /\s/.test(character);
}

/** Parse start tags and attributes while skipping raw script/style contents. */
export function parseHtml(source) {
  const elements = [];
  const stack = [];
  const voidTags = new Set([
    "area", "base", "br", "col", "embed", "hr", "img", "input", "link", "meta",
    "param", "source", "track", "wbr"
  ]);
  let cursor = 0;

  while (cursor < source.length) {
    const open = source.indexOf("<", cursor);
    if (open < 0) break;

    if (source.startsWith("<!--", open)) {
      const end = source.indexOf("-->", open + 4);
      cursor = end < 0 ? source.length : end + 3;
      continue;
    }

    let index = open + 1;
    if (source[index] === "/") {
      index += 1;
      const nameStart = index;
      while (/[A-Za-z0-9:-]/.test(source[index] || "")) index += 1;
      const tag = source.slice(nameStart, index).toLowerCase();
      const end = source.indexOf(">", index);
      cursor = end < 0 ? source.length : end + 1;
      for (let openIndex = stack.length - 1; openIndex >= 0; openIndex -= 1) {
        if (stack[openIndex].tag !== tag) continue;
        stack[openIndex].contentEnd = open;
        stack[openIndex].endOffset = cursor;
        stack.length = openIndex;
        break;
      }
      continue;
    }
    if (source[index] === "!" || source[index] === "?") {
      const end = source.indexOf(">", index + 1);
      cursor = end < 0 ? source.length : end + 1;
      continue;
    }
    if (!/[A-Za-z]/.test(source[index] || "")) {
      cursor = index;
      continue;
    }

    const tagStart = index;
    while (/[A-Za-z0-9:-]/.test(source[index] || "")) index += 1;
    const tag = source.slice(tagStart, index).toLowerCase();
    const attrs = Object.create(null);
    const attrOffsets = Object.create(null);
    let selfClosing = false;

    while (index < source.length) {
      while (isSpace(source[index])) index += 1;
      if (source[index] === ">") {
        index += 1;
        break;
      }
      if (source[index] === "/" && source[index + 1] === ">") {
        selfClosing = true;
        index += 2;
        break;
      }
      if (index >= source.length) break;

      const nameStart = index;
      while (index < source.length && !isSpace(source[index]) && !/[=/>]/.test(source[index])) {
        index += 1;
      }
      if (index === nameStart) {
        index += 1;
        continue;
      }
      const name = source.slice(nameStart, index).toLowerCase();
      while (isSpace(source[index])) index += 1;

      let value = "";
      if (source[index] === "=") {
        index += 1;
        while (isSpace(source[index])) index += 1;
        const quote = source[index];
        if (source.charCodeAt(index) === 34 || source.charCodeAt(index) === 39) {
          index += 1;
          const valueStart = index;
          while (index < source.length && source[index] !== quote) index += 1;
          value = source.slice(valueStart, index);
          if (source[index] === quote) index += 1;
        } else {
          const valueStart = index;
          while (index < source.length && !isSpace(source[index]) && source[index] !== ">") {
            index += 1;
          }
          value = source.slice(valueStart, index);
        }
      }
      if (!Object.hasOwn(attrs, name)) {
        attrs[name] = value;
        attrOffsets[name] = nameStart;
      }
    }

    const parent = stack.at(-1) || null;
    const element = {
      tag,
      attrs,
      attrOffsets,
      offset: open,
      contentStart: index,
      contentEnd: null,
      endOffset: null,
      parent,
      children: []
    };
    if (parent) parent.children.push(element);
    elements.push(element);
    if (!selfClosing && !voidTags.has(tag)) stack.push(element);
    cursor = index;

    if ((tag === "script" || tag === "style") && !selfClosing) {
      const closingTag = new RegExp(`</${tag}\\s*>`, "gi");
      closingTag.lastIndex = cursor;
      const closing = closingTag.exec(source);
      cursor = closing ? closing.index : source.length;
    }
  }

  return elements;
}

function isExternalReference(reference) {
  return /^(?:[A-Za-z][A-Za-z\d+.-]*:|\/\/|#|\?)/.test(reference);
}

function resourceReferences(element) {
  const { tag, attrs } = element;
  const references = [];
  const add = (attribute, kind) => {
    if (Object.hasOwn(attrs, attribute)) references.push({ attribute, kind, value: attrs[attribute] });
  };

  if (tag === 'script') add('src', 'script');
  if (tag === 'link') {
    const rel = (attrs.rel || '').toLowerCase().split(/\s+/);
    if (rel.some((name) => ['stylesheet', 'icon', 'apple-touch-icon', 'manifest', 'preload'].includes(name))) {
      add('href', rel.includes('stylesheet') ? 'stylesheet' : 'linked asset');
    }
  }
  if (['img', 'source', 'video', 'audio', 'embed', 'track'].includes(tag)) add('src', `${tag} asset`);
  if (tag === 'video') add('poster', 'video poster');
  if (tag === 'object') add('data', 'object asset');
  if (tag === 'input' && (attrs.type || '').toLowerCase() === 'image') add('src', 'image input asset');
  return references;
}

export function checkHtml(source, root, file = 'index.html') {
  const elements = parseHtml(source);
  const diagnostics = [];
  const ids = new Map();

  for (const element of elements) {
    if (!Object.hasOwn(element.attrs, 'id') || element.attrs.id === '') continue;
    const id = element.attrs.id;
    if (ids.has(id)) {
      diagnostics.push(diagnostic(file, source, element.attrOffsets.id, `Duplicate id "${id}".`));
    } else {
      ids.set(id, element);
    }
  }

  for (const element of elements) {
    for (const attribute of ['aria-controls', 'aria-describedby']) {
      if (!Object.hasOwn(element.attrs, attribute)) continue;
      for (const id of element.attrs[attribute].trim().split(/\s+/)) {
        if (id && !ids.has(id)) {
          diagnostics.push(diagnostic(
            file,
            source,
            element.attrOffsets[attribute],
            `${attribute} references missing id "${id}".`
          ));
        }
      }
    }

    if (element.tag === 'label' && Object.hasOwn(element.attrs, 'for')) {
      const id = element.attrs.for.trim();
      if (!id || !ids.has(id)) {
        diagnostics.push(diagnostic(
          file,
          source,
          element.attrOffsets.for,
          `Label for references missing id "${id}".`
        ));
      }
    }

    for (const reference of resourceReferences(element)) {
      const original = reference.value.trim();
      if (!original || isExternalReference(original)) continue;
      const offset = element.attrOffsets[reference.attribute];
      const withoutSuffix = original.split(/[?#]/, 1)[0];
      let decoded;
      try {
        decoded = decodeURIComponent(withoutSuffix);
      } catch {
        diagnostics.push(diagnostic(file, source, offset, `Malformed local ${reference.kind} URL "${original}".`));
        continue;
      }

      const htmlPath = path.resolve(root, file);
      const assetPath = decoded.startsWith('/')
        ? path.resolve(root, `.${decoded}`)
        : path.resolve(path.dirname(htmlPath), decoded);
      const relative = path.relative(root, assetPath);
      if (relative === '..' || relative.startsWith(`..${path.sep}`) || path.isAbsolute(relative)) {
        diagnostics.push(diagnostic(file, source, offset, `Local ${reference.kind} escapes the project root: "${original}".`));
        continue;
      }
      if (!existsSync(assetPath) || !statSync(assetPath).isFile()) {
        diagnostics.push(diagnostic(file, source, offset, `Missing local ${reference.kind} "${original}".`));
      }
    }
  }

  return diagnostics;
}

function hasClass(element, name) {
  return (element.attrs.class || "").split(/\s+/).includes(name);
}

function hasOnlyWhitespaceAroundChildren(source, element) {
  if (element.contentEnd === null) return false;
  let cursor = element.contentStart;
  for (const child of element.children) {
    if (source.slice(cursor, child.offset).trim()) return false;
    cursor = child.endOffset ?? child.offset;
  }
  return !source.slice(cursor, element.contentEnd).trim();
}

export function checkPalinodeMarkup(source, file = "index.html") {
  const elements = parseHtml(source);
  const diagnostics = [];
  const thought = elements.find((element) => element.attrs.id === "thought");

  if (!thought || thought.tag !== "textarea") {
    diagnostics.push(diagnostic(file, source, thought?.offset ?? 0, "Missing textarea #thought."));
  } else if ((thought.attrs.spellcheck || "").toLowerCase() !== "false") {
    diagnostics.push(diagnostic(
      file,
      source,
      thought.attrOffsets.spellcheck ?? thought.offset,
      "The #thought textarea must use spellcheck=\"false\"."
    ));
  }

  const releaseFrame = elements.find((element) => element.tag === "p" && hasClass(element, "release-fragment"));
  if (!releaseFrame) {
    diagnostics.push(diagnostic(file, source, 0, "Missing the .release-fragment still frame."));
    return diagnostics;
  }

  const validWords = releaseFrame.contentEnd !== null
    && releaseFrame.children.length > 0
    && hasOnlyWhitespaceAroundChildren(source, releaseFrame)
    && releaseFrame.children.every((word) => {
      if (word.tag !== "span" || !hasClass(word, "release-word")) return false;
      if (word.children.length === 0 || !hasOnlyWhitespaceAroundChildren(source, word)) return false;
      return word.children.every((letter) => {
        if (letter.tag !== "span" || letter.children.length > 0 || letter.contentEnd === null) return false;
        const character = source.slice(letter.contentStart, letter.contentEnd);
        return Array.from(character).length === 1 && /\S/.test(character);
      });
    });

  if (!validWords) {
    diagnostics.push(diagnostic(
      file,
      source,
      releaseFrame.offset,
      "Release still frame must use .release-word direct children containing only single-character letter spans."
    ));
  }
  return diagnostics;
}

/**
 * Blank comments and literals while preserving offsets and newlines. This keeps
 * privacy descriptions such as "localStorage is not used" out of API findings.
 */
export function maskJavaScript(source) {
  const output = Array.from(source);
  const blank = (start, end) => {
    for (let index = start; index < end; index += 1) {
      if (output[index] !== '\n' && output[index] !== '\r') output[index] = ' ';
    }
  };
  const regexKeywords = new Set([
    'await', 'case', 'delete', 'do', 'else', 'in', 'instanceof', 'of', 'return',
    'throw', 'typeof', 'void', 'yield'
  ]);
  const regexAllowed = (previous) => previous === ''
    || previous === '=>'
    || '([{=,:;!?&|+-*%^~<>'.includes(previous)
    || regexKeywords.has(previous);

  let previous = '';
  let index = 0;
  while (index < source.length) {
    const character = source[index];
    if (/\s/.test(character)) {
      index += 1;
      continue;
    }

    if (character === '/' && source[index + 1] === '/') {
      let end = index + 2;
      while (end < source.length && source[end] !== '\n' && source[end] !== '\r') end += 1;
      blank(index, end);
      index = end;
      continue;
    }
    if (character === '/' && source[index + 1] === '*') {
      let end = index + 2;
      while (end < source.length && !(source[end] === '*' && source[end + 1] === '/')) end += 1;
      end = Math.min(source.length, end + 2);
      blank(index, end);
      index = end;
      continue;
    }

    if (character === '"' || character === "'" || character === '`') {
      const quote = character;
      let end = index + 1;
      while (end < source.length) {
        if (source[end] === '\\') {
          end += 2;
          continue;
        }
        if (source[end] === quote) {
          end += 1;
          break;
        }
        end += 1;
      }
      blank(index, Math.min(end, source.length));
      index = end;
      previous = 'literal';
      continue;
    }

    if (character === '/' && regexAllowed(previous)) {
      let end = index + 1;
      let inClass = false;
      while (end < source.length) {
        if (source[end] === '\\') {
          end += 2;
          continue;
        }
        if (source[end] === '[') inClass = true;
        if (source[end] === ']') inClass = false;
        if (source[end] === '/' && !inClass) {
          end += 1;
          break;
        }
        if (source[end] === '\n' || source[end] === '\r') break;
        end += 1;
      }
      while (/[A-Za-z]/.test(source[end] || '')) end += 1;
      blank(index, end);
      index = end;
      previous = 'regex';
      continue;
    }

    if (/[A-Za-z_$]/.test(character)) {
      let end = index + 1;
      while (/[A-Za-z\d_$]/.test(source[end] || '')) end += 1;
      previous = source.slice(index, end);
      index = end;
      continue;
    }
    if (/[\d]/.test(character)) {
      let end = index + 1;
      while (/[A-Za-z\d_.]/.test(source[end] || '')) end += 1;
      previous = 'number';
      index = end;
      continue;
    }
    if (character === '=' && source[index + 1] === '>') {
      previous = '=>';
      index += 2;
      continue;
    }

    previous = character;
    index += 1;
  }

  return output.join('');
}

export function findPersistenceApis(source, file = 'app.js') {
  const code = maskJavaScript(source);
  const diagnostics = [];
  const rules = [
    { label: 'localStorage', pattern: /\blocalStorage\b/g },
    { label: 'sessionStorage', pattern: /\bsessionStorage\b/g },
    { label: 'indexedDB', pattern: /\bindexedDB\b/g },
    { label: 'openDatabase', pattern: /\bopenDatabase\b/g },
    { label: 'Cookie Store API', pattern: /\bcookieStore\b/g },
    { label: 'Cache Storage API', pattern: /\b(?:CacheStorage|caches)\b/g },
    { label: 'document.cookie', pattern: /\bdocument\s*\.\s*cookie\b/g },
    { label: 'persistent storage request', pattern: /\bnavigator\s*\.\s*storage\s*\.\s*persist\b/g }
  ];

  for (const rule of rules) {
    rule.pattern.lastIndex = 0;
    for (const match of code.matchAll(rule.pattern)) {
      diagnostics.push(diagnostic(file, source, match.index, `Forbidden persistence API: ${rule.label}.`));
    }
  }
  return diagnostics;
}

export function runChecks(root = PROJECT_ROOT) {
  const diagnostics = [];
  let html;
  let javascript;

  try {
    html = readFileSync(path.join(root, 'index.html'), 'utf8');
  } catch {
    diagnostics.push({ file: 'index.html', line: 1, column: 1, message: 'Unable to read index.html.' });
  }
  try {
    javascript = readFileSync(path.join(root, 'app.js'), 'utf8');
  } catch {
    diagnostics.push({ file: 'app.js', line: 1, column: 1, message: 'Unable to read app.js.' });
  }

  if (html !== undefined) {
    diagnostics.push(...checkHtml(html, root));
    diagnostics.push(...checkPalinodeMarkup(html));
  }
  if (javascript !== undefined) diagnostics.push(...findPersistenceApis(javascript));

  return diagnostics.sort((left, right) =>
    compareText(left.file, right.file)
    || left.line - right.line
    || left.column - right.column
    || compareText(left.message, right.message));
}

if (process.argv[1] && path.resolve(process.argv[1]) === SCRIPT_PATH) {
  const diagnostics = runChecks();
  if (diagnostics.length === 0) {
    console.log('check: 0 issues; HTML references, markup, local assets, and persistence checks passed.');
  } else {
    for (const issue of diagnostics) {
      console.error(`${issue.file}:${issue.line}:${issue.column}: ${issue.message}`);
    }
    console.error(`check: ${diagnostics.length} issue${diagnostics.length === 1 ? '' : 's'} found.`);
    process.exitCode = 1;
  }
}
