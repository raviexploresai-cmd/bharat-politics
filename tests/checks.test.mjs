// The checkers of the repository must pass.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { ROOT, needsBuild } from './read.mjs';
const run = (...a) => { const r = spawnSync(process.execPath, a, { cwd: ROOT, encoding: 'utf8', maxBuffer: 64e6 }); return [r.status, (r.stdout + r.stderr).split('\n').slice(-14).join('\n')]; };
test('data and articles are valid', () => { const [code, out] = run('scripts/validate.mjs'); assert.equal(code, 0, out); });
test('no internal link is broken', { skip: needsBuild }, () => { const [code, out] = run('scripts/check-links.mjs', 'dist', '--anchors'); assert.equal(code, 0, out); });
test('the registers in Markdown match the data', () => { const [code, out] = run('scripts/docs.mjs', '--check'); assert.equal(code, 0, out); });
