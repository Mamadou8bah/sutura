const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { spawnSync } = require('node:child_process');

function preparePwa(root, output = path.join(root, 'dist')) {
  const config = JSON.parse(fs.readFileSync(path.join(root, 'app.json'), 'utf8')).expo;
  const name = { 'sutura-app': 'Sutura', 'sutura-agent': 'Sutura Agent', 'sutura-merchant': 'Sutura Merchant' }[config.slug];
  if (!name) throw Error('Unknown Sutura app');
  const manifest = { id: '/', name, short_name: name, start_url: '/', scope: '/', display: 'standalone',
    orientation: 'portrait', lang: 'en', background_color: '#ffffff', theme_color: '#ffffff',
    description: `${name} wallet and payment services.`,
    icons: [192,512].map(size => ({ src: `/pwa/icon-${size}.png`, sizes: `${size}x${size}`, type: 'image/png', purpose: 'any' })) };
  fs.writeFileSync(path.join(output, 'manifest.webmanifest'), JSON.stringify(manifest, null, 2));
  const offline = `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="theme-color" content="#ffffff"><title>${name} · Offline</title><style>body{margin:0;background:#fff;color:#18181b;font:16px/1.5 system-ui,sans-serif;min-height:100dvh;display:grid;place-items:center}main{max-width:360px;padding:32px}img{width:72px;height:72px}h1{font-size:24px;line-height:1.2}p{color:#52525b}a{display:inline-block;background:#c2410c;color:#fff;text-decoration:none;padding:14px 24px;border-radius:28px;font-weight:600}a:focus-visible{outline:3px solid #18181b;outline-offset:4px}@media(prefers-color-scheme:dark){body{background:#18181b;color:#fafafa}p{color:#d4d4d8}a:focus-visible{outline-color:#fff}}</style><main><img src="/pwa/icon-192.png" alt="${name}"><h1>Connect to open ${name}</h1><p>Check your internet connection, then try again. Payments need a connection. If a payment was interrupted, check Activity before retrying.</p><a href="/">Try again</a></main></html>`;
  fs.writeFileSync(path.join(output, 'offline.html'), offline);
  fs.writeFileSync(path.join(output, 'pwa-register.js'), `if('serviceWorker' in navigator){window.addEventListener('load',()=>{navigator.serviceWorker.register('/sw.js',{updateViaCache:'none'}).then(reg=>{document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')reg.update().catch(()=>{});});}).catch(()=>{});});}`);
  const index = path.join(output, 'index.html');
  let html = fs.readFileSync(index, 'utf8');
  html = html.replace(/<!-- sutura-pwa:start -->[\s\S]*?<!-- sutura-pwa:end -->/g, '');
  html = html.replace(/<meta name="viewport"[^>]*>/, '<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">');
  html = html.replace('</head>', `<!-- sutura-pwa:start --><link rel="manifest" href="/manifest.webmanifest"><link rel="apple-touch-icon" sizes="180x180" href="/pwa/apple-touch-icon.png"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-title" content="${name}"><meta name="apple-mobile-web-app-status-bar-style" content="default"><meta name="theme-color" content="#ffffff"><script defer src="/pwa-register.js"></script><!-- sutura-pwa:end --></head>`);
  fs.writeFileSync(index, html);
  const files = [];
  function walk(directory) { for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    const file = path.join(directory, entry.name); if (entry.isDirectory()) walk(file);
    else files.push('/' + path.relative(output, file).split(path.sep).join('/'));
  } }
  walk(output);
  // Only exported static assets are eligible. Never cache HTML account views or API responses.
  const assets = files.filter(file => file !== '/sw.js' && /\.(?:js|css|png|jpg|jpeg|webp|svg|ttf|woff2?|ico)$/.test(file)).sort();
  const fingerprint = crypto.createHash('sha256').update(html + JSON.stringify(manifest));
  for (const file of [...assets, '/offline.html'].sort()) fingerprint.update(file).update(fs.readFileSync(path.join(output,file.slice(1))));
  const version = fingerprint.digest('hex').slice(0,16);
  const prefix = `sutura-pwa-${config.slug}-`;
  const worker = `const CACHE=${JSON.stringify(prefix+version)};const PREFIX=${JSON.stringify(prefix)};const ASSETS=new Set(${JSON.stringify(assets)});
self.addEventListener('install',event=>{event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(['/offline.html','/pwa/icon-192.png','/pwa/apple-touch-icon.png'])));});
self.addEventListener('activate',event=>{event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>key.startsWith(PREFIX)&&key!==CACHE).map(key=>caches.delete(key)))).then(()=>self.clients.claim()));});
self.addEventListener('fetch',event=>{const request=event.request;const url=new URL(request.url);if(request.method!=='GET'||url.origin!==self.location.origin||url.pathname.startsWith('/api/'))return;
if(request.mode==='navigate'){event.respondWith(fetch(request,{cache:'no-store'}).catch(()=>caches.match('/offline.html')));return;}
if(ASSETS.has(url.pathname)){event.respondWith(caches.open(CACHE).then(async cache=>{const cached=await cache.match(request);if(cached)return cached;const response=await fetch(request);if(response.ok&&response.type==='basic')await cache.put(request,response.clone());return response;}));}});
`;
  fs.writeFileSync(path.join(output, 'sw.js'), worker);
  return { manifest, assets, version };
}

if (require.main === module) {
  const root = process.cwd();
  const api = process.env.EXPO_PUBLIC_API_BASE_URL || 'https://suturagambia.onrender.com';
  if (new URL(api).protocol !== 'https:') throw Error('PWA production API must use HTTPS');
  const expo = path.join(path.dirname(require.resolve('expo/package.json', { paths: [root] })), 'bin/cli');
  const built = spawnSync(process.execPath, [expo,'export','--platform','web'], {
    cwd: root, stdio: 'inherit', env: { ...process.env, EXPO_PUBLIC_API_BASE_URL: api },
  });
  if (built.status !== 0) process.exit(built.status || 1);
  const result = preparePwa(root);
  console.log(`Prepared ${result.manifest.name} PWA (${result.version})`);
}
module.exports = { preparePwa };
