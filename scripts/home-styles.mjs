import postcss from 'postcss';
import { readFileSync, writeFileSync } from 'node:fs';

export function buildHomeStyles() {
  // Shared production subset for Home and Privacy. Keep Reboot, the grid and the utilities in their markup.
  const bootstrap = postcss.parse(readFileSync('public/assets/css/bootstrap.min.css', 'utf8'));
  const utilities = new Set([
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
  ]);
  bootstrap.walkRules((rule) => {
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
  writeFileSync('public/assets/css/bootstrap-home.min.css', bootstrap.toString());
}
