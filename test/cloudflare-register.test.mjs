import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';

// -B: never write test/__pycache__, which would make release checkouts dirty (prepare-pages clean-tree check).
test('Cloudflare token registration unit tests pass (mocked API, no network)', () => {
  const result = spawnSync('python3', ['-I', '-B', '-m', 'unittest', 'discover', '-s', 'test', '-p', 'test_cloudflare_register.py'], {
    cwd: new URL('..', import.meta.url),
    encoding: 'utf8',
  });
  assert.equal(result.status, 0, result.stderr);
});
