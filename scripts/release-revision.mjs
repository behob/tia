import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';

const [, , sha, action = '--check'] = process.argv;
assert.match(sha ?? '', /^[a-f0-9]{40}$/, 'Supply a full lowercase commit SHA');
assert(['--check', '--promote', '--live'].includes(action) && process.argv.length <= 4);
const repo = 'behob/tia';
const run = (cmd, ...args) => execFileSync(cmd, args, { encoding: 'utf8' }).trim();
const github = (path) => JSON.parse(run('gh', 'api', 'repos/' + repo + '/' + path));
const main = github('git/ref/heads/main').object.sha;
const runs = github('actions/workflows/verify.yml/runs?event=push&head_sha=' + sha).workflow_runs;
const latest = runs
  .filter(
    (r) =>
      r.head_sha === sha &&
      r.head_repository?.full_name === repo &&
      (action === '--live' ? r.head_branch === 'main' : r.head_branch !== 'main'),
  )
  .sort((a, b) => b.id - a.id)[0];
assert(
  latest?.status === 'completed' && latest.conclusion === 'success',
  'Need a successful Verify website push run for this SHA and target',
);
console.log('Verified', sha, latest.html_url);
if (action === '--live') {
  assert.equal(main, sha, 'GitHub main differs');
  const response = await fetch('https://tiadecors.com/revision.txt?sha=' + sha, {
    redirect: 'error',
    cache: 'no-store',
    signal: AbortSignal.timeout(15000),
  });
  assert.equal(response.status, 200);
  assert.equal((await response.text()).trim(), sha, 'Production revision differs');
  console.log('Production revision matches');
} else {
  assert.equal(github('compare/' + main + '...' + sha).status, 'ahead', 'Expected a fast-forward from main');
  if (action === '--promote') {
    assert.equal(run('git', 'rev-parse', 'HEAD'), sha);
    assert.equal(run('git', 'status', '--porcelain'), '', 'Working tree must be clean');
    run('git', 'push', 'https://github.com/' + repo + '.git', sha + ':refs/heads/main');
    assert.equal(github('git/ref/heads/main').object.sha, sha);
  } else console.log('Fast-forward eligible. No changes made.');
}
