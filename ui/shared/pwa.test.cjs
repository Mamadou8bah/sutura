const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), os = require('node:os'), vm = require('node:vm');
const { preparePwa } = require('./build-pwa.cjs');

test('all app manifests are installable and service workers bypass money requests and private data', async () => {
  for (const slug of ['sutura-app','sutura-agent','sutura-merchant']) {
    const root = fs.mkdtempSync(path.join(os.tmpdir(),'sutura-pwa-'));
    try {
      fs.mkdirSync(path.join(root,'dist/assets'),{recursive:true});
      fs.writeFileSync(path.join(root,'app.json'),JSON.stringify({expo:{slug}}));
      fs.writeFileSync(path.join(root,'dist/index.html'),'<html><head></head><body></body></html>');
      fs.writeFileSync(path.join(root,'dist/assets/app-hash.js'),'fixture');
      const first = preparePwa(root);
      assert.equal(preparePwa(root).version,first.version,'An identical build must not create an endless worker update');
      fs.writeFileSync(path.join(root,'dist/assets/app-hash.js'),'changed fixture');
      assert.notEqual(preparePwa(root).version,first.version,'Changing static content must create a fresh cache');
      const manifest = JSON.parse(fs.readFileSync(path.join(root,'dist/manifest.webmanifest')));
      assert.equal(manifest.display,'standalone'); assert.equal(manifest.icons.length,2);
      assert.match(fs.readFileSync(path.join(root,'dist/index.html'),'utf8'),/apple-touch-icon/);
      const handlers = {};
      const context = {
        self:{ location:{origin:'https://app.example'}, addEventListener:(name,fn)=>handlers[name]=fn }, URL, Set,
        fetch: async () => { throw Error('Fixture offline'); },
        caches: { match: async file => { assert.equal(file,'/offline.html'); return 'offline-page'; } },
      };
      vm.runInNewContext(fs.readFileSync(path.join(root,'dist/sw.js'),'utf8'),context);
      for (const request of [
        {method:'POST',url:'https://app.example/api/v1/transfers'},
        {method:'GET',url:'https://app.example/api/v1/wallets'},
        {method:'GET',url:'https://suturagambia.onrender.com/api/v1/wallets'},
        {method:'GET',url:'https://app.example/account.json'},
      ]) handlers.fetch({request,respondWith(){assert.fail('Private request was intercepted');}});
      assert.equal(handlers.sync,undefined,'Money writes must never be replayed using background sync');
      let fallback;
      handlers.fetch({request:{method:'GET',url:'https://app.example/',mode:'navigate'},respondWith(value){fallback=value;}});
      assert.equal(await fallback,'offline-page','An offline launch must not show cached account HTML');
    } finally { fs.rmSync(root,{recursive:true,force:true}); }
  }
});
