import { execFileSync } from 'node:child_process';
import { appendFileSync, readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

export function releasePlan({ cwd = process.cwd(), tag = '', bump = 'auto' } = {}) {
  const git = (...args) => execFileSync('git', args, { cwd, encoding: 'utf8' }).trim();
  const stableTag = /^v\d+\.\d+\.\d+$/;
  if (!['auto', 'patch', 'minor'].includes(bump)) throw new Error('Invalid version bump');

  if (tag) {
    if (!stableTag.test(tag)) throw new Error('Expected a stable version tag such as v1.5.2');
    const manifest = JSON.parse(git('show', `${tag}:package.json`));
    if (`v${manifest.version}` !== tag) throw new Error('Tag does not match package.json version');
    return { tag, new_release: false, bump: '' };
  }

  const lastTag = git('tag', '--merged', 'HEAD', '--list', 'v*', '--sort=-version:refname')
    .split('\n')
    .find(value => stableTag.test(value));
  if (!lastTag) throw new Error('No reachable release tag found');
  const version = JSON.parse(readFileSync(`${cwd}/package.json`, 'utf8')).version;
  if (`v${version}` !== lastTag) throw new Error('package.json must match the latest release tag');
  const authors = git('log', '--format=%an <%ae>', `${lastTag}..HEAD`);
  if (!authors) return { tag: lastTag, new_release: false, bump: '' };

  const kind =
    bump === 'auto'
      ? authors.split('\n').every(author => /renovate/i.test(author))
        ? 'patch'
        : 'minor'
      : bump;
  const [major, minor, patch] = version.split('.').map(Number);
  const next = kind === 'patch' ? `${major}.${minor}.${patch + 1}` : `${major}.${minor + 1}.0`;
  return { tag: `v${next}`, new_release: true, bump: kind };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const plan = releasePlan({
    tag: process.env.RELEASE_TAG,
    bump: process.env.RELEASE_BUMP || 'auto',
  });
  const output =
    Object.entries(plan)
      .map(([key, value]) => `${key}=${value}`)
      .join('\n') + '\n';
  if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, output);
  process.stdout.write(output);
}
