import { describe, it, expect } from 'vitest';
import { verifyConditions } from '../src/index.js';
import type { PluginContext } from '@vmvarela/semantic-release-shared';
import { mkdtempSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import os from 'node:os';

const context: PluginContext = {
  logger: { log: () => {}, error: () => {} },
  nextRelease: { version: '1.0.0' },
  branch: { name: 'main' },
  repositoryUrl: 'https://github.com/vmvarela/my-cli',
  env: {},
  cwd: '/tmp/test',
};

describe('manpage', () => {
  it('passes with valid source', async () => {
    const tmpdir = mkdtempSync(path.join(os.tmpdir(), 'manpage-'));
    writeFileSync(path.join(tmpdir, 'test.1'), '.TH TEST 1');
    await expect(verifyConditions({ source: path.join(tmpdir, 'test.1') }, { ...context, cwd: '/' })).resolves.toBeUndefined();
  });
  it('rejects missing source', async () => {
    await expect(verifyConditions({ source: '/nonexistent/man.1' }, context)).rejects.toThrow();
  });
  it('rejects empty config', async () => {
    await expect(verifyConditions({}, context)).rejects.toThrow();
  });
});
