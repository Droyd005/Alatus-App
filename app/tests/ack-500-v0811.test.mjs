import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {EventEmitter} from 'node:events';
import {WhatsAppBridge,connectionPlan,disconnectDiagnostic} from '../src/wa.mjs';
import {setupDirs} from '../src/core.mjs';

test('dependencia exata 7.0.2 e guarda no GitHub Actions',()=>{
 const pkg=JSON.parse(fs.readFileSync(new URL('../package.json',import.meta.url),'utf8'));
 assert.equal(pkg.dependencies.baileys,'7.0.2');
 assert.match(fs.readFileSync(new URL('../../.github/workflows/windows-preview.yml',import.meta.url),'utf8'),/ACK-03: dependencia sem handler/);
});
test('ACK presente no modulo instalado, quando disponivel',t=>{
 const pkg=path.resolve('node_modules/baileys/package.json');
 if(!fs.existsSync(pkg)){t.skip('Sem instalacao npm local; GitHub Actions verifica modulo real');return;}
 assert.equal(JSON.parse(fs.readFileSync(pkg,'utf8')).version,'7.0.2');
 assert.match(fs.readFileSync(path.resolve('node_modules/baileys/lib/Socket/messages-recv.js'),'utf8'),/CB:status/);
});
test('erro 500 distingue ACK sem incluir texto privado no diagnostico',()=>{
 assert.equal(disconnectDiagnostic(500,new Error('Stream Errored (ack) SECRETO')),'stream_ack');
 assert.equal(disconnectDiagnostic(500,new Error('Generic internal error')),'erro_500_indeterminado');
 assert.equal(disconnectDiagnostic(405,new Error('x')),'versao_web_rejeitada');
 assert.equal(disconnectDiagnostic(401,new Error('x')),'sessao_removida');
 assert.equal(connectionPlan(500,0).retry,false);
});
test('queda 500 mede tempo e nao reinicia nem elimina credenciais',async()=>{
 setupDirs();
 let sock;
 const bridge=new WhatsAppBridge('real',{baileys:{default:()=>{sock={ev:new EventEmitter(),end:()=>{}};return sock;},useMultiFileAuthState:async()=>({state:{creds:{keep:true}},saveCreds:async()=>{}})},pino:{default:()=>({})}});
 await bridge.connect();sock.ev.emit('connection.update',{connection:'open'});bridge.connectedSince=Date.now()-3000;
 sock.ev.emit('connection.update',{connection:'close',lastDisconnect:{error:Object.assign(new Error('Stream Errored (ack)'),{output:{statusCode:500}})}});
 const status=bridge.publicStatus();
 assert.equal(status.status,'erro');assert.equal(status.lastDisconnectDetail,'stream_ack');
 assert.equal(status.lastDisconnectCode,500);assert.ok(status.lastConnectionDurationMs>=2900);
 assert.equal(bridge.retryTimer,null);await bridge.shutdown();
});
