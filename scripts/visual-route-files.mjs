import { existsSync, realpathSync, statSync } from 'node:fs';
import { isAbsolute, relative, resolve, sep } from 'node:path';

export function resolveStaticFile(distDir, requestUrl) {
  const root = resolve(distDir);
  if (!existsSync(root) || !statSync(root).isDirectory()) return null;

  let pathname;
  try {
    pathname = decodeURIComponent(new URL(requestUrl, 'http://127.0.0.1').pathname);
  } catch (error) {
    if (error instanceof TypeError || error instanceof URIError) return null;
    throw error;
  }

  if (pathname.includes('\0')) return null;

  const realRoot = realpathSync(root);
  const resolveWithinRoot = (path) => {
    const target = resolve(root, `.${path}`);
    const relativePath = relative(root, target);
    if (
      relativePath === '..' ||
      relativePath.startsWith(`..${sep}`) ||
      isAbsolute(relativePath)
    ) {
      return null;
    }
    return target;
  };
  const isWithinRealRoot = (target) => {
    const relativePath = relative(realRoot, realpathSync(target));
    return (
      relativePath !== '..' &&
      !relativePath.startsWith(`..${sep}`) &&
      !isAbsolute(relativePath)
    );
  };

  const requestedPath = pathname.endsWith('/') ? `${pathname}index.html` : pathname;
  let target = resolveWithinRoot(requestedPath);
  if (!target) return null;

  if (existsSync(target) && statSync(target).isDirectory()) {
    target = resolveWithinRoot(`${pathname}/index.html`);
  }
  if (!target) return null;

  if (!existsSync(target)) {
    target = resolveWithinRoot(`${pathname}.html`);
  }
  if (!target) return null;

  if (!existsSync(target)) {
    target = resolveWithinRoot(`${pathname}/index.html`);
  }
  if (!target || !existsSync(target) || !statSync(target).isFile()) return null;
  if (!isWithinRealRoot(target)) return null;

  return realpathSync(target);
}
