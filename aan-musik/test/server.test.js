import test from 'node:test';
import assert from 'node:assert/strict';
process.env.NODE_ENV = 'test';
const { server } = await import('../server.js');
test('server hanya menyajikan isi folder public', async () => {
  await new Promise(r => server.listen(0, r)); const u = `http://localhost:${server.address().port}`;
  try {
    assert.match(await (await fetch(u + '/')).text(), /Aan Musik/);
    assert.equal((await fetch(u + '/mesin.js')).headers.get('content-type'), 'text/javascript; charset=utf-8');
    for (const p of ['/..%2fserver.js', '/%2e%2e%2fpackage.json', '/tidak-ada', '/%']) assert.equal((await fetch(u + p)).status, 404, p);
  } finally { server.close(); }
});
