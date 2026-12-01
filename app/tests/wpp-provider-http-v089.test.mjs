import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import os from 'node:os';
import fs from 'node:fs';
import {spawn} from 'node:child_process';
import {randomUUID} from 'node:crypto';
const home=fs.mkdtempSync(path.join(os.tmpdir(),'alatus-provider-http-'));
const port=42000+Math.floor(Math.random()*1500),base=`http://127.0.0.1:${port}`;
const post=(p,payload)=>fetch(base+p,{method:'POST',headers:{Origin:base,'X-Alatus-Request':'1','Content-Type':'application/json'},body:JSON.stringify(payload)});
const get=async p=>(await fetch(base+p)).json();
let child;
async function start(){
 child=spawn(process.execPath,[path.resolve('server.mjs')],{cwd:path.resolve('.'),env:{...process.env,ALATUS_HOME:home,ALATUS_PORT:String(port),ALATUS_MODE:'simulacao',ALATUS_TEST_SKIP_OCR:'1'},stdio:'ignore'});
 for(let n=0;n<110;n++){try{if((await fetch(base+'/api/health')).ok)return;}catch{}await new Promise(r=>setTimeout(r,50));}
 throw Error('Servidor local não iniciou');
}
async function stop(){const c=child;if(!c)return;child=null;await new Promise(r=>{c.once('exit',r);c.kill();setTimeout(r,2000).unref();});}
test.before(start);test.after(async()=>{await stop();fs.rmSync(home,{recursive:true,force:true});});
test('WPPConnect e unico provedor e a API de troca nao existe',async()=>{
 const status=await get('/api/status');assert.equal(status.provider,'wppconnect');
 let response=await fetch(base+'/api/provider');assert.equal(response.status,404);
 response=await post('/api/provider',{provider:'baileys',confirm:'TROCAR PROVEDOR'});assert.equal(response.status,404);
 assert.equal(fs.existsSync(path.join(home,'data','whatsapp-provider.json')),false);
 await stop();await start();
 assert.equal((await get('/api/status')).provider,'wppconnect');
});
test('a migracao pausa agendamento antigo apenas uma vez e preserva a fila',async()=>{
 const migration=JSON.parse(fs.readFileSync(path.join(home,'data','wppconnect-only-v089.json'),'utf8'));
 assert.equal(migration.provider,'wppconnect');
 const initial=await get('/api/schedule');assert.equal(initial.schedule.enabled,false);
 const png=Buffer.from('89504e470d0a1a0a0000000d4948445200000040000000400806000000aa6971de0000009649444154789cedd04111c03000c3b075fc39a730f4a885c0e7b36dd0015a037480d6001da0354007680dd0015a037480d6001da0354007680dd0015a037480d6001da0354007680dd0015a037480d6001da0354007680dd0015a037480d6001da0354007680dd0015a037480d6001da0354007680dd0015a037480d6001da0354007680dd0015a037480d6001da0354007680dd0015a037480d6001da0354007680dd0015a0374807601553a047c1bcf264d0000000049454e44ae426082','hex');
 let response=await post('/api/upload',{filename:'teste.png',data:'data:image/png;base64,'+png.toString('base64'),skipOcr:true});
 assert.equal(response.status,201);const {image}=await response.json();
 const groups=(await get('/api/groups')).groups;
 response=await post('/api/outbox/add',{imageId:image.id,groupIds:[groups[0].id],caption:'Legenda',requestId:randomUUID()});
 assert.equal(response.status,201);
 response=await post('/api/schedule',{enabled:true,intervalMinutes:20,confirm:'ATIVAR AUTOMATICO'});
 assert.equal(response.status,200);await stop();await start();
 assert.equal((await get('/api/schedule')).schedule.enabled,true,'Sem nova migracao a programacao continua como configurada pelo operador');
 assert.equal((await get('/api/outbox')).items.length,1);
});
test('interface nao oferece selecao de provedor e corrige confirmacao do historico',()=>{
 const html=fs.readFileSync(path.resolve('public/index.html'),'utf8');
 const js=fs.readFileSync(path.resolve('public/app.js'),'utf8');
 for(const id of ['providerChoice','saveProvider','providerStatus'])assert.doesNotMatch(html,new RegExp(`id="${id}"`));
 assert.doesNotMatch(js,/api\/provider|\bprompt\s*\(/);
 assert.match(js,/\/api\/jobs\/wipe/);
});
