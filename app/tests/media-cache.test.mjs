import test from 'node:test';
import assert from 'node:assert/strict';
import {EventEmitter} from 'node:events';
import {mkdtempSync,rmSync,writeFileSync} from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {createMediaUploadCache} from '../src/media-cache.mjs';
import {WppConnectBridge} from '../src/wpp.mjs';
import {DIR} from '../src/core.mjs';
import {processPublicationQueue} from '../src/queue.mjs';

test('cache expira, limita entradas e não permite modificar resposta anterior',()=>{
 let clock=1;
 const cache=createMediaUploadCache({maxEntries:2,ttlMs:50,now:()=>clock});
 cache.set('image:A',Buffer.from('a'));
 const a=cache.get('image:A');a[0]=98;
 assert.equal(cache.get('image:A').toString(),'a');
 cache.set('image:B',Buffer.from('b'));
 cache.set('image:C',Buffer.from('c'));
 assert.equal(cache.get('image:A'),undefined);
 assert.equal(cache.snapshot().entries,2);
 clock+=100;
 assert.equal(cache.get('image:B'),undefined);
 cache.clear();assert.equal(cache.snapshot().entries,0);
});

test('WPPConnect: 96 envios, 8 imagens e legendas isoladas',async()=>{
 const root=mkdtempSync(path.join(os.tmpdir(),'alatus-wpp-media-'));
 const old={...DIR};const imageDir=path.join(root,'images');
 const fs=await import('node:fs');fs.mkdirSync(imageDir,{recursive:true});
 Object.assign(DIR,{data:path.join(root,'data'),logs:path.join(root,'logs'),session:path.join(root,'session'),images:imageDir});
 fs.mkdirSync(DIR.logs,{recursive:true});
 let sent=0,peak=0,active=0;const b=new WppConnectBridge('real');b.status='conectado';
 const ids=Array.from({length:12},(_,i)=>`group-${i}@g.us`);
 b.lastGroups=ids.map(id=>({id,permission:'permitido'}));
 b.client={sendImage:async(id,file,filename,caption)=>{active++;peak=Math.max(active,peak);
  try {assert.ok(ids.includes(id));assert.ok(fs.existsSync(file));assert.ok(filename.endsWith('.png'));
   assert.match(caption,/Legenda/);await new Promise(r=>setTimeout(r,1));return {id:`msg-${++sent}`,ack:0};}
  finally{active--;}}};
 try {for(let n=0;n<8;n++){
  const filename=path.join(imageDir,`carga-${n}.png`);writeFileSync(filename,Buffer.alloc(64,1));
  const job={mode:'real',results:[]};
  const outcome=await processPublicationQueue({job,record:{groupIds:ids,caption:`Legenda ${n}`,imagePath:filename},
   bridge:b,groupNames:new Map(),concurrency:1});
  assert.equal(outcome.uncertain,false);assert.equal(job.results.length,12);
 }
 assert.equal(sent,96);assert.equal(peak,1);
 } finally {await b.shutdown();Object.assign(DIR,old);rmSync(root,{recursive:true,force:true});}
});
