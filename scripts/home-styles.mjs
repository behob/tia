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
  buildSubset('home', new Set(shared));
  buildSubset(
    'spaces',
    new Set([
      ...shared,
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
      'accordion-collapse',
      'accordion-body',
      'collapse',
    ]),
  );
}

function buildSubset(name, utilities) {
  const bootstrap = postcss.parse(readFileSync('public/assets/css/bootstrap.min.css', 'utf8'));
  bootstrap.walkRules((rule) => {
    // These Bootstrap wrappers and validation states are absent from the compact templates.
    if (
      rule.selectors.every((selector) =>
        /\.(form-floating|input-group|was-validated|is-invalid|is-valid)\b/.test(selector),
      )
    ) {
      rule.remove();
      return;
    }
    // Keep grouped element selectors such as .h3,h3 in Reboot.
    if (rule.selectors.some((selector) => !selector.includes('.'))) return;
    const classes = [...rule.selector.matchAll(/\.([a-zA-Z][\w-]*)/g)];
    if (classes.length && !classes.some(([, name]) => utilities.has(name))) rule.remove();
  });
  bootstrap.walkAtRules((rule) => {
    if (rule.name.endsWith('keyframes') || rule.nodes?.length === 0) rule.remove();
  });
  bootstrap.walkComments((comment) => {
    if (comment.text.includes('sourceMappingURL')) comment.remove();
  });
  writeFileSync(`public/assets/css/bootstrap-${name}.min.css`, bootstrap.toString());
}
