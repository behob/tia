import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import test from 'node:test';
import { resolveStaticFile } from './visual-route-files.mjs';

test('resolves built routes without allowing paths outside the client directory', () => {
  const tempDir = mkdtempSync(join(realpathSync(tmpdir()), 'tia-visual-routes-'));
  const distDir = join(tempDir, 'client');
  const outsideFile = join(tempDir, 'secret.txt');
  mkdirSync(join(distDir, 'about'), { recursive: true });
  writeFileSync(join(distDir, 'index.html'), 'home');
  writeFileSync(join(distDir, 'about.html'), 'about');
  writeFileSync(join(distDir, 'about', 'index.html'), 'about index');
  writeFileSync(join(distDir, 'contact.html'), 'contact');
  writeFileSync(outsideFile, 'secret');
  symlinkSync(outsideFile, join(distDir, 'secret.txt'));

  try {
    assert.equal(resolveStaticFile(distDir, '/'), join(distDir, 'index.html'));
    assert.equal(resolveStaticFile(distDir, '/about'), join(distDir, 'about', 'index.html'));
    assert.equal(resolveStaticFile(distDir, '/contact'), join(distDir, 'contact.html'));
    assert.equal(resolveStaticFile(distDir, '/about/?view=mobile'), join(distDir, 'about', 'index.html'));
    assert.equal(resolveStaticFile(distDir, '/..%2Fsecret.txt'), null);
    assert.equal(resolveStaticFile(distDir, '/secret.txt'), null);
    assert.equal(resolveStaticFile(distDir, '/%'), null);
  } finally {
    rmSync(tempDir, { recursive: true, force: true });
  }
});
