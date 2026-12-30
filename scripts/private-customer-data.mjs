import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { readSeCustomers } from './se-customer-sync.mjs';

const endpoint = '/__local/customer-master';
const loopback = address => address === '::1' || address === '127.0.0.1' || address === '::ffff:127.0.0.1';

export function privateCustomerData() {
 return {
  name: 'private-customer-data',
  apply: 'serve',
  configureServer(server) {
   const dataPath = resolve(server.config.root, '.local-data/customer-master.json');
   server.middlewares.use(async (request, response, next) => {
    const requestPath = request.url?.split('?')[0];
    if (![endpoint, '/__local/se-customers'].includes(requestPath)) return next();
    response.setHeader('Cache-Control', 'no-store');
    response.setHeader('Cross-Origin-Resource-Policy', 'same-origin');
    response.setHeader('X-Content-Type-Options', 'nosniff');
    let validHost = false;
    let validOrigin = !request.headers.origin;
    try {
     const target = new URL(`http://${request.headers.host}`);
     validHost = ['localhost', '127.0.0.1', '[::1]'].includes(target.hostname);
     if (request.headers.origin) validOrigin = request.headers.origin === target.origin;
    } catch { /* Reject invalid Host and Origin headers. */ }
    const site = request.headers['sec-fetch-site'];
    if (!loopback(request.socket.remoteAddress) || !validHost || !validOrigin || (site && !['same-origin', 'none'].includes(site))) {
     response.statusCode = 403;
     return response.end('Local access only');
    }
    if (request.method !== 'GET') {
     response.statusCode = 405;
     response.setHeader('Allow', 'GET');
     return response.end();
    }
    try {
     const data = requestPath === '/__local/se-customers'
      ? JSON.stringify(await readSeCustomers(server.config.root))
      : await readFile(dataPath, 'utf8');
     JSON.parse(data);
     response.setHeader('Content-Type', 'application/json; charset=utf-8');
     response.end(data);
    } catch (error) {
     if (error.code === 'ENOENT') {
      response.setHeader('Content-Type', 'application/json; charset=utf-8');
      return response.end('[]');
     }
     response.statusCode = 500;
     response.end('Unable to load local customer data');
    }
   });
   server.watcher.add(dataPath);
   const notify = path => { if (resolve(path) === dataPath) server.ws.send({ type: 'custom', event: 'private-customers-updated' }); };
   server.watcher.on('change', notify);
   server.watcher.on('add', notify);
   server.watcher.on('unlink', notify);
  },
 };
}
