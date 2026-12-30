import assert from 'node:assert/strict';
import http from 'node:http';
import { readFile } from 'node:fs/promises';

const base = 'http://127.0.0.1:5173';
const records = JSON.parse(await readFile('.local-data/customer-master.json', 'utf8'));
const local = await fetch(`${base}/__local/customer-master`);
assert.equal(local.status, 200);
assert.equal(local.headers.get('cache-control'), 'no-store');
assert.equal(local.headers.get('cross-origin-resource-policy'), 'same-origin');
assert.deepEqual(await local.json(), records);

for (const headers of [
 { Origin: 'https://example.com' },
 { Origin: 'http://localhost:9999' },
 { 'Sec-Fetch-Site': 'cross-site' },
]) {
 const blocked = await fetch(`${base}/__local/customer-master`, { headers });
 assert.equal(blocked.status, 403, `Request using ${Object.keys(headers).join(', ')} must be blocked`);
}
const invalidHost = await new Promise((resolve, reject) => {
 const request = http.get(`${base}/__local/customer-master`, { headers: { Host: 'example.com' } }, response => {
  response.resume();
  resolve(response.statusCode);
 });
 request.on('error', reject);
});
assert.equal(invalidHost, 403);
const method = await fetch(`${base}/__local/customer-master`, { method: 'POST' });
assert.equal(method.status, 405);

for (const path of [
 '/.local-data/customer-master.json',
 '/.local-data/customer-master.json?raw',
 `/@fs${process.cwd()}/.local-data/customer-master.json`,
]) {
 const blocked = await fetch(new URL(path, base));
 assert.equal(blocked.status, 403);
 const body = await blocked.text();
 for (const record of records) assert.ok(!body.includes(record.name));
}
console.log('Passed: local import, no caching, blocked cross-origin access, blocked direct file access, and read-only endpoint.');
