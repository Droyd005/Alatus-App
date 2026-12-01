import test from 'node:test';
import assert from 'node:assert/strict';
import {EventEmitter} from 'node:events';
import {mkdtempSync,rmSync,existsSync,readFileSync} from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import {WppConnectBridge,normalizeWppGroup,locateChrome} from '../src/wpp.mjs';
import {DIR,setupDirs} from '../src/core.mjs';

function delay(ms=5){return new Promise(r=>setTimeout(r,ms));}
test('normaliza IDs WPPConnect, nome do grupo e permissões',()=>{
 const own='5511999999999@c.us';
 const g={id:{_serialized:'111-222@g.us'},name:'Grupo de teste',groupMetadata:{announce:true,participants:[{id:{_serialized:own},admin:null}]}};
 assert.deepEqual(normalizeWppGroup(g,own),{id:'111-222@g.us',name:'Grupo de teste',demo:false,permission:'sem_permissao'});
 assert.equal(normalizeWppGroup({...g,groupMetadata:{announce:false}},own).permission,'permitido');
 assert.equal(normalizeWppGroup({id:'abc@c.us',name:'Individual'},own),null);
});
test('encontra Chrome/Edge sem depender de nomes de usuários',()=>{
 const opts={platform:'win32',env:{PROGRAMFILES:'C:/Apps','PROGRAMFILES(X86)':'C:/X86',LOCALAPPDATA:'C:/Local'},
  exists:p=>p.replaceAll('\\','/').endsWith('/Microsoft/Edge/Application/msedge.exe')};
 assert.match(locateChrome(opts),/msedge.exe/);
 assert.equal(locateChrome({env:{},platform:'linux',exists:()=>false}),null);
});
test('QR assíncrono, conexão, grupos, imagem com legenda, ACK e sessão separada',async()=>{
 const tmp=mkdtempSync(path.join(os.tmpdir(),'alatus-wpp-'));
 const old={...DIR};Object.assign(DIR,{data:path.join(tmp,'data'),session:path.join(tmp,'data','session'),logs:path.join(tmp,'logs'),images:path.join(tmp,'images')});
 setupDirs();
 let options,resolveClient,uploads=[];const states=new EventEmitter();
 const client={
  getWid:async()=> '5511999999999@c.us',
  getAllGroups:async()=>[
   {id:{_serialized:'111-222@g.us'},name:'Aberto',groupMetadata:{announce:false}},
   {id:{_serialized:'333-444@g.us'},name:'Restrito',groupMetadata:{announce:true,participants:[{id:'5511999999999@c.us',admin:null}]}}
  ],
  onAck:cb=>{states.on('ack',cb);return {dispose(){}};},
  onStateChange:cb=>{states.on('state',cb);return {dispose(){}};},
  sendImage:async(...args)=>{uploads.push(args);return {id:'image-123',ack:1};},
  close:async()=>true
 };
 const mock={create:async opts=>{options=opts;return new Promise(resolve=>resolveClient=resolve);}};
 const bridge=new WppConnectBridge('real',{wppconnect:mock,chromePath:'/test/chrome'});
 try{
  assert.equal(bridge.hasSavedSession(),false);
  const start=await bridge.connect();assert.equal(start.status,'conectando');
  for(let n=0;n<50&&!options;n++)await delay();
  assert.ok(options);assert.equal(options.logQR,false);
  assert.ok(options.puppeteerOptions.userDataDir.includes('wppconnect'));
  assert.ok(!options.puppeteerOptions.userDataDir.includes('session-backup'));
  options.catchQR('data:image/png;base64,AA==');
  assert.equal(bridge.status,'aguardando_qr');
  assert.match(bridge.qr,/^data:image\/png;base64/);
  options.statusFind('qrReadSuccess');assert.equal(bridge.status,'finalizando_pareamento');
  resolveClient(client);await bridge.startPromise;
  assert.equal(bridge.status,'conectado');assert.equal(bridge.connectedNumber,'+5511999999999');
  assert.equal(bridge.hasSavedSession(),true);
  const groups=await bridge.groups();assert.equal(groups.length,2);
  assert.equal(groups.find(g=>g.name==='Restrito').permission,'sem_permissao');
  const image=path.join(DIR.images,'carga.png');const fs=await import('node:fs');fs.writeFileSync(image,Buffer.alloc(80,1));
  const sent=await bridge.send('111-222@g.us',image,'Minha legenda');
  assert.equal(sent.messageId,'image-123');assert.equal(sent.deliveryStatus,'confirmado_servidor');
  assert.deepEqual(uploads[0],['111-222@g.us',image,'carga.png','Minha legenda']);
  await assert.rejects(bridge.send('333-444@g.us',image,'teste'),/administradores/);
  assert.equal(uploads.length,1,'grupo restrito nunca recebe tentativa');
  states.emit('ack',{to:'111-222@g.us',id:'image-123',ack:2});
  assert.equal(bridge.getDeliveryStatus('111-222@g.us','image-123').deliveryStatus,'entrega_dispositivo');
  assert.equal(readFileSync(bridge.authMarker,'utf8').length>0,true);
  await bridge.shutdown();assert.equal(bridge.hasSavedSession(),true);
 }finally{Object.assign(DIR,old);rmSync(tmp,{recursive:true,force:true});}
});
test('falha incerta da imagem não pode originar reenvio implícito',async()=>{
 const b=new WppConnectBridge('real');b.status='conectado';b.lastGroups=[{id:'g@g.us',permission:'permitido'}];
 b.prepareImage=async()=>'/virtual/imagem.png';let attempts=0;
 b.client={sendImage:async()=>{attempts++;throw Error('Browser disconnected during upload');}};
 await assert.rejects(b.send('g@g.us','/virtual/imagem.png','Teste'),/disconnected/);
 assert.equal(attempts,1);
});
