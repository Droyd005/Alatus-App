import test from 'node:test';
import assert from 'node:assert/strict';
import {EventEmitter} from 'node:events';
import {WhatsAppBridge,connectionPlan} from '../src/wa.mjs';
import {setupDirs} from '../src/core.mjs';
setupDirs();
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
test('405 faz no maximo uma tentativa com identificacao Web atual; 401 nao faz',()=>{
 assert.deepEqual(connectionPlan(405,0),{retry:true,reason:'web_version_rejected',delay:1400});
 assert.equal(connectionPlan(405,1).retry,false);
 assert.equal(connectionPlan(401,0).retry,false);
});
test('na primeira conexao, mantem versao padrao e sessao do usuario',async()=>{
 const configurations=[]; let saved=0,queries=0;
 const dep={default:cfg=>{configurations.push(cfg);return {ev:new EventEmitter(),end:()=>{}};},
 useMultiFileAuthState:async()=>({state:{creds:{saved:true}},saveCreds:async()=>saved++}),
 fetchLatestWaWebVersion:async()=>{queries++;return {version:[2,3000,1234567890],isLatest:true};}};
 const bridge=new WhatsAppBridge('real',{baileys:dep,pino:{default:()=>({})}});
 await bridge.connect();assert.equal(configurations.length,1);
 assert.equal(configurations[0].version,undefined);
 assert.equal(configurations[0].auth.creds.saved,true);
 assert.equal(queries,0);
 bridge.socket.ev.emit('connection.update',{connection:'close',lastDisconnect:{error:{output:{statusCode:405}}}});
 assert.equal(bridge.forceLiveWebVersion,true);
 // Nao deixar timer pendente: construir segundo socket pelo mesmo caminho de _start.
 bridge._clearTimer();
 await bridge._start();
 assert.deepEqual(configurations[1].version,[2,3000,1234567890]);
 assert.equal(queries,1);assert.equal(configurations[1].auth.creds.saved,true);
 await bridge.shutdown();
});
test('405 persistente nao provoca reconexoes infinitas',async()=>{
 const sockets=[];
 const dep={default:()=>{const s={ev:new EventEmitter(),end:()=>{}};sockets.push(s);return s;},
 useMultiFileAuthState:async()=>({state:{creds:{}},saveCreds:async()=>{}}),
 fetchLatestWaWebVersion:async()=>({version:[2,3000,987654321],isLatest:true})};
 const b=new WhatsAppBridge('real',{baileys:dep,pino:{default:()=>({})}});
 await b.connect();sockets[0].ev.emit('connection.update',{connection:'close',lastDisconnect:{error:{output:{statusCode:405}}}});
 b._clearTimer(); await b._start();
 sockets[1].ev.emit('connection.update',{connection:'close',lastDisconnect:{error:{output:{statusCode:405}}}});
 assert.equal(b.status,'erro');assert.match(b.lastError,/405/);assert.equal(b.retryTimer,null);
 await b.shutdown();
});
test('consulta de versao sem resposta confiavel nao abre socket incompatível',async()=>{
 let count=0;
 const dep={default:()=>{count++;return {ev:new EventEmitter(),end:()=>{}};},
 useMultiFileAuthState:async()=>({state:{creds:{}},saveCreds:async()=>{}}),
 fetchLatestWaWebVersion:async()=>({version:[2,3000,1],isLatest:false})};
 const b=new WhatsAppBridge('real',{baileys:dep,pino:{default:()=>({})}});
 b.forceLiveWebVersion=true;
 await b.connect();assert.equal(b.status,'erro');assert.match(b.lastError,/revisao atual confiavel/);assert.equal(count,0);
 await b.shutdown();
});
