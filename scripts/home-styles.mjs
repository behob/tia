import postcss from 'postcss';
import { readFileSync, writeFileSync } from 'node:fs';

export function buildHomeStyles() {
  const shared = [
    'container',
    'row',
    'col-md-6',
    'col-md-12',
    'col-lg-3',
    'col-lg-4',
    'col-lg-6',
    'col-lg-8',
    'col-xl-3',
    'gy-4',
    'gy-5',
    'gy-xl-0',
    'd-flex',
    'd-lg-block',
    'align-items-center',
    'align-items-start',
    'align-items-end',
    'form-control',
    'mb-0',
    'overflow-hidden',
    'text-center',
  ];
  const spaces = [
    ...shared,
    'small',
    'bg-white',
    'col-lg-5',
    'col-lg-7',
    'col-lg-9',
    'gy-lg-0',
    'mw-100',
    'progress',
    'progress-bar',
    'accordion',
    'accordion-item',
    'accordion-button',
    'accordion-header',
    'accordion-body',
    'collapse',
  ];
  const site = [...spaces, 'fade', 'justify-content-center', 'nav', 'tab-content', 'tab-pane'];
  const source = postcss.parse(readFileSync('node_modules/bootstrap/dist/css/bootstrap.min.css', 'utf8'));
  const header = readFileSync('node_modules/bootstrap/dist/css/bootstrap.css', 'utf8').match(/\/\*![\s\S]*?\*\//)[0];
  for (const [suffix, names] of [
    ['-home', shared],
    ['-spaces', spaces],
    ['', site],
  ]) {
    const css = buildSubset(source.clone(), new Set(names));
    writeFileSync('public/assets/css/bootstrap' + suffix + '.min.css', header + css);
  }
}

// Bootstrap 6 prefixes responsive utilities, changes its spacing scale and
// styles the accordion trigger as the header. Match the existing Astro markup.
function themeSelector(selector) {
  return selector
    .replace(/\.(md|lg|xl)\\:(col|d|gy)-/g, '.$2-$1-')
    .replace(/\.gy-(\d+)\b/g, (_, step) => ({ 7: '.gy-4', 12: '.gy-5' })[step] ?? '.unused-gutter')
    .replace(/\.accordion-header\b/g, '.accordion-button');
}
function buildSubset(css, utilities) {
  css.walkAtRules('media', (rule) => {
    rule.params = rule.params
      .replaceAll('1024px', '992px')
      .replaceAll('1280px', '1200px')
      .replaceAll('1536px', '1400px');
  });
  const states = new Set(['active', 'show', 'collapsed', 'disabled']);
  css.walkRules((rule) => {
    const selectors = rule.selectors.map(themeSelector).filter((selector) => {
      if (selector.startsWith(':where(.row)>') || selector.includes('\\') || selector.includes('[data-vc'))
        return false;
      const classes = [...selector.matchAll(/\.([a-zA-Z][\w-]*)/g)].map((m) => m[1]);
      return (
        !classes.length ||
        (classes.some((c) => utilities.has(c)) && classes.every((c) => utilities.has(c) || states.has(c)))
      );
    });
    if (!selectors.length) rule.remove();
    else rule.selector = selectors.join(',');
  });
  // The theme relies on padded columns and negative margins for edge alignment.
  css.walkRules('.container', (rule) =>
    rule.walkDecls('max-width', (d) => {
      d.value = { '1200px': '1140px', '1440px': '1320px' }[d.value] ?? d.value;
    }),
  );
  css.walkRules('.row', (rule) => {
    rule.walkDecls('gap', (d) => d.remove());
    rule.append('margin-inline:calc(-.5 * var(--bs-gutter-x));margin-top:calc(-1 * var(--bs-gutter-y))');
  });
  css.walkRules('.row>*', (rule) =>
    rule.append('padding-inline:calc(.5 * var(--bs-gutter-x));margin-top:var(--bs-gutter-y)'),
  );
  if (utilities.has('mw-100')) css.append('.mw-100{max-width:100%!important}');
  if (utilities.has('accordion'))
    css.append(
      '@layer components{.accordion-header{margin:0}.accordion-button{display:flex;align-items:center}.accordion-button:after{flex-shrink:0;margin-inline-start:auto}}',
    );
  // Follow variable references transitively to keep the inline CSS small.
  const used = new Set();
  function collect(value) {
    for (const [, name] of value.matchAll(/var\((--[\w-]+)/g)) used.add(name);
  }
  const variables = new Map();
  css.walkDecls((d) => {
    if (!d.prop.startsWith('--')) return collect(d.value);
    if (!variables.has(d.prop)) variables.set(d.prop, []);
    variables.get(d.prop).push(d);
  });
  for (const name of used) for (const d of variables.get(name) ?? []) collect(d.value);
  for (const [name, decls] of variables) if (!used.has(name)) for (const d of decls) d.remove();
  css.walkComments((c) => c.remove());
  css.walkAtRules((r) => {
    if (r.name.endsWith('keyframes')) r.remove();
  });
  function prune(node) {
    node.each((child) => {
      if (child.nodes) {
        prune(child);
        if (!child.nodes.length) child.remove();
      }
    });
  }
  prune(css);
  // Preserve utility precedence over later theme rules such as .section-heading.
  css.walkAtRules('layer', (rule) => {
    if (rule.params === 'utilities') {
      rule.walkDecls((decl) => {
        if (!decl.prop.startsWith('--')) decl.important = true;
      });
    }
  });
  // Keep Bootstrap ahead of the theme in the same cascade. Otherwise the
  // theme's unlayered universal reset erases container and column padding.
  css.walkAtRules('layer', (rule) => {
    if (rule.nodes) rule.replaceWith(...rule.nodes);
    else rule.remove();
  });
  return css.toString();
}
