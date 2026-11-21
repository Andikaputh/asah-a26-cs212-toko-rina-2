import test from 'node:test';
import assert from 'node:assert/strict';
import { loadConfigFromFile } from 'vite';

test('Vite proxy defaults to local v1 and accepts an explicit alternate API port', async () => {
  const previous = process.env.V1_API_TARGET;
  try {
    delete process.env.V1_API_TARGET;
    const normal = await loadConfigFromFile({ command: 'serve', mode: 'development' });
    assert.equal(normal.config.server.proxy['/api'].target, 'http://127.0.0.1:8080');
    assert.equal(normal.config.server.host, '127.0.0.1');
    process.env.V1_API_TARGET = 'http://127.0.0.1:18080';
    const alternate = await loadConfigFromFile({ command: 'serve', mode: 'development' });
    assert.equal(alternate.config.server.proxy['/api'].target, 'http://127.0.0.1:18080');
    assert.equal(alternate.config.server.host, '127.0.0.1');
  } finally {
    if (previous === undefined) delete process.env.V1_API_TARGET;
    else process.env.V1_API_TARGET = previous;
  }
});
