import postcss from 'postcss';
import { readFileSync, writeFileSync } from 'node:fs';

export function buildHomeStyles() {
  // Preserve Bootstrap's reset, variables, responsive grid and used utilities.
  // The homepage has no Bootstrap JS components. Other routes use the full file.
  const bootstrap = postcss.parse(readFileSync('public/assets/css/bootstrap.min.css', 'utf8'));
  const utilities = new Set([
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
    if (
      classes.length &&
      !classes.some(([, name]) => utilities.has(name) || /^(container|row|col|g[xy]?)(-|$)/.test(name))
    )
      rule.remove();
  });
  bootstrap.walkAtRules((rule) => {
    if (rule.name.endsWith('keyframes') || rule.nodes?.length === 0) rule.remove();
  });
  bootstrap.walkComments((comment) => {
    if (comment.text.includes('sourceMappingURL')) comment.remove();
  });
  writeFileSync('public/assets/css/bootstrap-home.min.css', bootstrap.toString());
}
