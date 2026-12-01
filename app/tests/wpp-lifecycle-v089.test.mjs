import test from 'node:test';
import assert from 'node:assert/strict';
import {WppConnectBridge} from '../src/wpp.mjs';

test('WPPConnect em modo simulacao nao requer navegador',async()=>{
 const b=new WppConnectBridge('simulacao');
 assert.equal((await b.connect()).status,'simulacao');
 assert.equal((await b.groups()).length,2);
 await b.shutdown();
});
test('ao desconectar, nao reutiliza mensagem antiga nem apaga a sessao',async()=>{
 const b=new WppConnectBridge('real');b.status='conectado';
 let closed=0;b.client={close:async()=>{closed++;}};
 b.deliveryTracker.observe('g@g.us','sent',2);
 await b.shutdown();
 assert.equal(closed,1);assert.equal(b.getDeliveryStatus('g@g.us','sent'),null);
 assert.equal(b.status,'desconectado');
});
