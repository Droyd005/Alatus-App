import test from 'node:test';
import assert from 'node:assert/strict';
import {EventEmitter} from 'node:events';
import {createDeliveryTracker} from '../src/delivery.mjs';
import {WppConnectBridge} from '../src/wpp.mjs';
import {setupDirs} from '../src/core.mjs';
// Cada arquivo de teste roda em processo isolado no Node: preparar logs antes de shutdown().
setupDirs();

const group='equipe@g.us';
test('ID gerado não equivale a confirmação do servidor, entregue ou lido',()=>{
 const updates=[];const tracker=createDeliveryTracker({onChange:x=>updates.push(x)});
 let x=tracker.observe(group,'msg-001',1);
 assert.equal(x.deliveryStatus,'aguardando_servidor');
 x=tracker.observe(group,'msg-001',2);assert.equal(x.deliveryStatus,'confirmado_servidor');
 x=tracker.observe(group,'msg-001',3);assert.equal(x.deliveryStatus,'entrega_dispositivo');
 x=tracker.observe(group,'msg-001',4);assert.equal(x.deliveryStatus,'lido');
 tracker.observe(group,'msg-001',1);assert.equal(updates.length,4,'Não regride nem duplica estados');
 assert.equal(tracker.get(group,'msg-001').deliveryStatus,'lido');
 assert.equal(tracker.get(group,'msg-inexistente'),null);
});
test('falha tardia vence ACK, mas não inicia nova tentativa',()=>{
 let transitions=0;const tracker=createDeliveryTracker({onChange:()=>transitions++});
 tracker.observe(group,'msg-err',2);
 tracker.observe(group,'msg-err',0);
 tracker.observe(group,'msg-err',3);
 assert.equal(tracker.get(group,'msg-err').deliveryStatus,'falhou');
 assert.equal(transitions,2);
 assert.equal(tracker.observe(group,'msg-err',undefined),null);
 assert.equal(tracker.observe('outro@s.whatsapp.net','msg-err',4),null);
});
test('cache de confirmação é limitado e pode ser limpo sem tocar credenciais',()=>{
 const tracker=createDeliveryTracker({maxEntries:2});
 for(let n=0;n<4;n++)tracker.observe(group,'msg-'+n,2);
 assert.equal(tracker.size(),2);assert.equal(tracker.get(group,'msg-0'),null);
 tracker.clear();assert.equal(tracker.size(),0);
});
test('WPPConnect: ACK de envio e confirmacao posterior',async()=>{
 const b=new WppConnectBridge('real');b.status='conectado';
 b.lastGroups=[{id:group,permission:'permitido'}];b.prepareImage=async()=>'/virtual/carga.png';
 b.client={sendImage:async()=>({id:'msg-001',ack:0})};
 const r=await b.send(group,'/virtual/carga.png','Texto');
 assert.equal(r.deliveryStatus,'aguardando_servidor');
 const update=b.deliveryTracker.observe(group,r.messageId,3);
 assert.equal(update.deliveryStatus,'entrega_dispositivo');
 await b.shutdown();assert.equal(b.getDeliveryStatus(group,r.messageId),null);
});
