import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { releasePlan } from './release-plan.mjs';

function repository(t) {
  const cwd = mkdtempSync(join(tmpdir(), 'ghost-release-'));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  const git = (...args) => execFileSync('git', args, { cwd, stdio: 'pipe' });
  git('init', '-b', 'main');
  git('config', 'user.name', 'Maintainer');
  git('config', 'user.email', 'maintainer@example.com');
  writeFileSync(join(cwd, 'package.json'), JSON.stringify({ version: '1.5.1' }));
  git('add', 'package.json');
  git('commit', '-m', 'Initial release');
  git('tag', 'v1.5.1');
  return { cwd, git };
}

test('unchanged weeks reuse the immutable tag without a version bump', t => {
  const { cwd } = repository(t);
  assert.deepEqual(releasePlan({ cwd }), { tag: 'v1.5.1', new_release: false, bump: '' });
});

test('dependency-only changes get a patch; other changes get a minor', t => {
  const { cwd, git } = repository(t);
  git('commit', '--allow-empty', '--author=renovate[bot] <bot@renovate.com>', '-m', 'Update axios');
  assert.deepEqual(releasePlan({ cwd }), { tag: 'v1.5.2', new_release: true, bump: 'patch' });
  git('commit', '--allow-empty', '-m', 'Improve extension');
  assert.deepEqual(releasePlan({ cwd }), { tag: 'v1.6.0', new_release: true, bump: 'minor' });
  assert.equal(releasePlan({ cwd, bump: 'patch' }).tag, 'v1.5.2');
});

test('a failed publication can retry its exact tag after main advances', t => {
  const { cwd, git } = repository(t);
  git('commit', '--allow-empty', '-m', 'New change');
  assert.deepEqual(releasePlan({ cwd, tag: 'v1.5.1' }), {
    tag: 'v1.5.1',
    new_release: false,
    bump: '',
  });
});

test('a release commit becomes the checkpoint for retries and the next week', t => {
  const { cwd, git } = repository(t);
  writeFileSync(join(cwd, 'package.json'), JSON.stringify({ version: '1.6.0' }));
  git('add', 'package.json');
  git('commit', '-m', 'chore(release): 1.6.0 [skip ci]');
  git('tag', 'v1.6.0');
  assert.equal(releasePlan({ cwd }).new_release, false);
  git('commit', '--allow-empty', '--author=renovate[bot] <bot@renovate.com>', '-m', 'Update axios');
  assert.equal(releasePlan({ cwd }).tag, 'v1.6.1');
});

test('unmerged and prerelease tags do not affect scheduled version selection', t => {
  const { cwd, git } = repository(t);
  git('switch', '-c', 'other');
  git('commit', '--allow-empty', '-m', 'Other branch');
  git('tag', 'v99.0.0');
  git('switch', 'main');
  git('tag', 'v2.0.0-beta.1');
  assert.equal(releasePlan({ cwd }).tag, 'v1.5.1');
});

test('invalid tags and mismatched versions fail before publishing', t => {
  const { cwd, git } = repository(t);
  assert.throws(() => releasePlan({ cwd, tag: 'main' }), /stable version tag/);
  git('tag', 'v2.0.0');
  assert.throws(() => releasePlan({ cwd, tag: 'v2.0.0' }), /does not match/);
  assert.throws(() => releasePlan({ cwd }), /must match/);
  assert.throws(() => releasePlan({ cwd, bump: 'major' }), /Invalid/);
});
