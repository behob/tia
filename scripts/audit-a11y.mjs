import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

const distDir = join(process.cwd(), 'dist', 'client');

function walkHtml(dir) {
  return readdirSync(dir).flatMap((entry) => {
    const fullPath = join(dir, entry);
    const stats = statSync(fullPath);

    if (stats.isDirectory()) {
      return walkHtml(fullPath);
    }

    return entry === 'index.html' ? [fullPath] : [];
  });
}

function routeFromHtml(file) {
  const relativePath = relative(distDir, file).split(sep).join('/');
  return relativePath === 'index.html' ? '/' : `/${relativePath.replace(/\/index\.html$/, '')}`;
}

function attr(tag, name) {
  const match = tag.match(new RegExp(`\\s${name}=(["'])(.*?)\\1`, 'i'));
  return match?.[2] ?? '';
}

function hasTextContent(markup) {
  let inTag = false;
  let quote = null;

  for (let index = 0; index < markup.length; index++) {
    if (!inTag && markup.startsWith('<!--', index)) {
      const commentEnd = markup.indexOf('-->', index + 4);
      if (commentEnd === -1) return false;
      index = commentEnd + 2;
      continue;
    }

    const character = markup[index];
    if (!inTag) {
      if (character === '<') {
        inTag = true;
      } else if (!/\s/.test(character)) {
        return true;
      }
      continue;
    }

    if (quote) {
      if (character === quote) quote = null;
    } else if (character === '"' || character === "'") {
      quote = character;
    } else if (character === '>') {
      inTag = false;
    }
  }

  return false;
}

const failures = [];
const routes = existsSync(distDir)
  ? walkHtml(distDir)
      .map((file) => ({ file, route: routeFromHtml(file) }))
      .filter(({ route }) => !route.startsWith('/gallary-'))
  : [];

for (const { route, file } of routes) {
  if (!existsSync(file)) {
    failures.push(`${route}: missing built HTML`);
    continue;
  }

  const html = readFileSync(file, 'utf8');
  const ids = new Map();

  for (const match of html.matchAll(/\sid=(["'])(.*?)\1/g)) {
    const id = match[2];
    ids.set(id, (ids.get(id) ?? 0) + 1);
  }

  for (const [id, count] of ids.entries()) {
    if (count > 1) {
      failures.push(`${route}: duplicate id "${id}"`);
    }
  }

  for (const match of html.matchAll(/<img\b[^>]*>/gi)) {
    const tag = match[0];

    if (!/\salt(?:=(["']).*?\1|(?=\s|\/?>))/i.test(tag)) {
      failures.push(`${route}: image missing alt attribute`);
    }

    if (route === '/' && /^(img|post|project|service|about|sponsor|shape)$/i.test(attr(tag, 'alt'))) {
      failures.push(`${route}: generic image alt "${attr(tag, 'alt')}"`);
    }
  }

  for (const match of html.matchAll(/<button\b[^>]*>([\s\S]*?)<\/button>/gi)) {
    const tag = match[0];
    const label = attr(tag, 'aria-label') || attr(tag, 'title') || hasTextContent(match[1]);

    if (!label) {
      failures.push(`${route}: button missing accessible name`);
    }
  }

  for (const match of html.matchAll(/<(input|textarea|select)\b[^>]*>/gi)) {
    const tag = match[0];
    const type = attr(tag, 'type').toLowerCase();

    if (type === 'hidden' || attr(tag, 'aria-hidden') === 'true') {
      continue;
    }

    const id = attr(tag, 'id');
    const hasLabel = id ? new RegExp(`<label\\b[^>]*\\sfor=(["'])${id}\\1`, 'i').test(html) : false;
    const hasAccessibleName =
      hasLabel || attr(tag, 'aria-label') || attr(tag, 'aria-labelledby') || attr(tag, 'placeholder');

    if (!hasAccessibleName) {
      failures.push(`${route}: form control missing accessible name`);
    }
  }
}

if (failures.length > 0) {
  console.error(failures.join('\n'));
  process.exit(1);
}

console.log(`Accessibility audit passed for ${routes.length} routes.`);
