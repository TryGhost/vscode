import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

// Inspect the actual artifact sent to both registries, rather than only the checkout.
const vsix = process.argv[2] || 'ghost.vsix';
const files = execFileSync('unzip', ['-Z1', vsix], { encoding: 'utf8' }).trim().split('\n');
const manifest = JSON.parse(execFileSync('unzip', ['-p', vsix, 'extension/package.json']));
const source = JSON.parse(readFileSync('package.json'));
assert.equal(manifest.version, source.version);
assert.equal(manifest.publisher, 'TryGhost');
assert.equal(manifest.name, 'ghost');
assert.deepEqual(
  execFileSync('unzip', ['-p', vsix, 'extension/out/extension.js']),
  readFileSync('out/extension.js'),
  'VSIX must contain the freshly built bundle',
);
assert.ok(files.includes('extension/files/deploy-theme.yml'));
assert.ok(
  !files.some(file => /^extension\/(node_modules|scripts|src)\//.test(file)),
  'Bundled extension must not ship redundant dependencies or development files',
);
console.log(`Verified ${vsix}: TryGhost.ghost@${manifest.version}`);
