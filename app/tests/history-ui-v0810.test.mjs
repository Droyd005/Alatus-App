import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const js=fs.readFileSync(new URL('../public/app.js',import.meta.url),'utf8');
const html=fs.readFileSync(new URL('../public/index.html',import.meta.url),'utf8');
const server=fs.readFileSync(new URL('../server.mjs',import.meta.url),'utf8');
test('limpeza total usa duas confirmacoes nativas e nao chama prompt',()=>{
 assert.match(js,/clearAllJobs.*addEventListener/s);
 assert.match(js,/CONFIRMAÇÃO FINAL/);
 assert.doesNotMatch(js,/prompt\s*\(/);
 assert.match(html,/id="clearAllJobs"/);
 assert.match(server,/pathname==='\/api\/jobs\/wipe'/);
 assert.match(js,/confirm:'APAGAR TODO O HISTORICO'/);
});
