// Host-half check: run the plugin's own list/read logic against the real
// workspace so we know the BI tab will actually discover bi-dashboard.html.
//
// index.js imports nothing from Cordis, so it loads directly here — the same
// way the DSH profile resolves it.
import { createService } from '../index.js';

const HOME = 'G:\\dsh-pro\\t100';

const service = createService();

const listing = await service.listHtml(HOME, true);
console.log('scanned dir           :', HOME);
console.log('html files found      :', listing.length);
for (const e of listing) console.log('  -', e.relPath, e.size, 'bytes');

const dash = listing.find((e) => /bi-dashboard\.html?$/i.test(e.name));
if (!dash) {
  console.log('FAIL: bi-dashboard.html not found under the workspace');
  process.exitCode = 1;
} else {
  const file = await service.readHtml(dash.path);
  console.log('read                  :', file.name, file.size, 'bytes');
  console.log('starts with           :', JSON.stringify(file.html.slice(0, 60)));
  const archives = await service.listArchives(HOME + '\\downloads').catch((e) => ({ error: e.message }));
  console.log('downloads archives    :', archives.error ? 'ERR ' + archives.error : archives.length);
  console.log('ALL OK');
}
