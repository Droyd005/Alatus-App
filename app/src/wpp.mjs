import fs from 'node:fs';
import path from 'node:path';
import {randomUUID} from 'node:crypto';
import {setTimeout as delay} from 'node:timers/promises';
import {DIR,audit} from './core.mjs';
import {createDeliveryTracker} from './delivery.mjs';
import {groupPostingPermission} from './group-permissions.mjs';

const STATES_CLOSED = new Set(['browserClose','autocloseCalled','serverClose','disconnectedMobile','desconnectedMobile']);
function jid(value){
 if(typeof value==='string')return value;
 if(!value||typeof value!=='object')return '';
 return value._serialized||value.serialized||
  (value.user&&value.server?`${value.user}@${value.server}`:'')||
  (typeof value.id==='string'?value.id:'');
}
function msgId(value){
 if(typeof value==='string')return value;
 if(!value||typeof value!=='object')return '';
 return typeof value.id==='string'?value.id:value._serialized||value.serialized||'';
}
function wppAckStatus(ack){
 // WPPConnect: -1 erro, 0 pendente, 1 servidor, 2 entregue, 3 lido, 4 reproduzido.
 return Number.isInteger(ack)?(ack<0?0:Math.min(4,ack+1)):1;
}
export function normalizeWppGroup(chat,ownWid=''){
 const id=jid(chat?.id||chat?.wid);
 if(!id.endsWith('@g.us'))return null;
 const metadata=chat.groupMetadata||chat.metadata||{};
 const name=String(chat.name||chat.formattedTitle||chat.subject||metadata.subject||'Grupo sem nome');
 const identity=[ownWid].filter(Boolean);
 const participants=Array.isArray(metadata.participants)?metadata.participants.map(p=>({
  ...p,id:jid(p.id),phoneNumber:jid(p.phoneNumber),lid:jid(p.lid),
 })):[];
 const permission=groupPostingPermission({...metadata,participants,announce:metadata.announce===true||chat.announce===true},identity).status;
 return {id,name,demo:false,permission};
}
export function locateChrome({env=process.env,platform=process.platform,exists=fs.existsSync}={}){
 const locations=[env.ALATUS_CHROME_PATH,env.PUPPETEER_EXECUTABLE_PATH];
 if(platform==='win32')for(const root of [env.PROGRAMFILES,env['PROGRAMFILES(X86)'],env.LOCALAPPDATA].filter(Boolean)){
  for(const sub of ['Google/Chrome/Application/chrome.exe','Microsoft/Edge/Application/msedge.exe','Chromium/Application/chrome.exe'])locations.push(path.join(root,sub));
 }else locations.push('/usr/bin/google-chrome','/usr/bin/chromium','/usr/bin/chromium-browser');
 return locations.find(p=>typeof p==='string'&&p.length>0&&exists(p))||null;
}

// A implementacao WPPConnect compartilha apenas a interface de fila com o Baileys.
// Suas credenciais ficam em pasta distinta e nunca sao copiadas ou convertidas.
export class WppConnectBridge {
 constructor(mode='simulacao',dependencies={}){
  this.mode=mode;this.provider='wppconnect';this.dependencies=dependencies;
  this.status=mode==='simulacao'?'simulacao':'desconectado';this.qr=null;this.qrCreatedAt=null;this.lastError=null;
  this.client=null;this.startPromise=null;this.generation=0;this.shuttingDown=false;
  this.lastGroups=[];this.connectedNumber=null;this.lastDisconnectCode=null;
  this.deliveryTracker=createDeliveryTracker({onChange:value=>this.onDeliveryUpdate?.(value)});this.onDeliveryUpdate=null;
  this.root=path.join(DIR.data,'wppconnect');this.tokenFolder=path.join(this.root,'tokens');this.browserFolder=path.join(this.root,'chrome-profile');
  this.authMarker=path.join(this.root,'authenticated.flag');
  this.mediaCache={clear:()=>{}}; // Interface de cache mantida para o controlador de fila.
 }
 publicStatus(){return {provider:this.provider,mode:this.mode,status:this.status,qr:this.qr,qrCreatedAt:this.qrCreatedAt,
  lastError:this.lastError,connected:this.status==='conectado',connectedNumber:this.connectedNumber,
  groupsLoaded:this.lastGroups.length,reconnectAttempt:0,lastDisconnectCode:this.lastDisconnectCode};}
 hasSavedSession(){return fs.existsSync(this.authMarker);}
 async connect({restart=false}={}){
  if(this.mode==='simulacao')return this.publicStatus();
  if(this.shuttingDown)throw new Error('Aplicativo encerrando.');
  if(this.startPromise){
   // create() so resolve apos o login. Nao iniciar um segundo Chrome no mesmo perfil.
   if(restart)throw new Error('Conexao WPPConnect ainda iniciando. Aguarde o QR ou feche e reabra o ALATUS.');
   return this.publicStatus();
  }
  if(restart){await this._closeClient();this.lastGroups=[];this.connectedNumber=null;}
  else if(this.client){
   if(this.status==='conectado')return this.publicStatus();
   await this._closeClient();
  }
  this.status='conectando';this.lastError=null;this.qr=null;this.qrCreatedAt=null;
  const gen=++this.generation;
  this.startPromise=this._start(gen).catch(e=>{
   if(gen!==this.generation||this.shuttingDown)return;
   this.status='erro';this.qr=null;this.lastError='WPPConnect: '+String(e.message||e).slice(0,250);
   audit('wppconnect_conexao_erro',{error:String(e.message||e).slice(0,200)});
  }).finally(()=>{if(gen===this.generation)this.startPromise=null;});
  // Nao aguardar o QR ou o login dentro do HTTP /api/connect.
  return this.publicStatus();
 }
 async _start(gen){
  const imported=this.dependencies.wppconnect||await import('@wppconnect-team/wppconnect').catch(()=>{
   throw new Error('WPPConnect nao esta instalado. Confira a compilacao no GitHub Actions.');
  });
  const create=imported.create||imported.default?.create;
  if(typeof create!=='function')throw new Error('API WPPConnect incompatível com esta versao.');
  const executablePath=this.dependencies.chromePath||locateChrome();
  if(!executablePath&&!this.dependencies.allowBrowserAutoDetect)throw new Error('Chrome ou Edge nao encontrado. Instale o Google Chrome ou defina ALATUS_CHROME_PATH.');
  fs.mkdirSync(this.tokenFolder,{recursive:true});fs.mkdirSync(this.browserFolder,{recursive:true});
  const options={session:'alatus',headless:true,logQR:false,updatesLog:false,disableWelcome:true,
   autoClose:90000,tokenStore:'file',folderNameToken:this.tokenFolder,useChrome:!!executablePath,
   browserArgs:['--no-first-run','--no-default-browser-check'],
   puppeteerOptions:{userDataDir:this.browserFolder,...(executablePath?{executablePath}:{})},
   catchQR:(base64)=>{
    if(gen!==this.generation||this.shuttingDown||typeof base64!=='string')return;
    const data=base64.startsWith('data:image/')?base64:`data:image/png;base64,${base64}`;
    if(!/^data:image\/(png|jpeg);base64,[a-z\d+/=]+$/i.test(data))return;
    this.qr=data;this.qrCreatedAt=new Date().toISOString();this.status='aguardando_qr';this.lastError=null;
    audit('wppconnect_qr_gerado');
   },
   statusFind:(state)=>{
    if(gen!==this.generation||this.shuttingDown)return;
    if(state==='qrReadSuccess'){this.qr=null;this.status='finalizando_pareamento';}
    else if(state==='notLogged'&&this.status!=='aguardando_qr')this.status='conectando';
    else if(STATES_CLOSED.has(state)){
     this.qr=null;this.status='erro';this.lastError=`WPPConnect: navegador ou sessao encerrada (${state}). Reinicie conexao.`;
    }
   }
  };
  const client=await create(options);
  if(gen!==this.generation||this.shuttingDown){await client?.close?.();return;}
  this.client=client;
  if(typeof client?.onAck==='function')client.onAck(ack=>{
   if(gen!==this.generation||this.shuttingDown)return;
   const group=jid(ack?.to||ack?.from);
   const id=msgId(ack?.id);
   if(group.endsWith('@g.us')&&id){this.deliveryTracker.observe(group,id,wppAckStatus(ack.ack));}
  });
  if(typeof client?.onStateChange==='function')client.onStateChange(state=>{
   if(gen!==this.generation||this.shuttingDown)return;
   if(['CONFLICT','UNPAIRED','UNLAUNCHED','DISCONNECTED'].includes(String(state).toUpperCase())){
    this.status='erro';this.lastError=`WPPConnect: estado ${state}. Reinicie a conexao.`;
   }
  });
  try{const own=typeof client.getWid==='function'?await client.getWid():'';
   this.connectedNumber=/^\d{10,15}@c\.us$/.test(jid(own))?'+'+jid(own).split('@')[0]:null;
  }catch{this.connectedNumber=null;}
  if(gen!==this.generation||this.shuttingDown){await client?.close?.();return;}
  this.status='conectado';this.lastError=null;this.qr=null;this.qrCreatedAt=null;
  fs.writeFileSync(this.authMarker,new Date().toISOString(),{mode:0o600});
  audit('wppconnect_conectado');
 }
 async _closeClient(){
  const client=this.client;this.client=null;
  if(client){try{await client.close();}catch(e){audit('wppconnect_fechamento_erro',{error:String(e.message||e).slice(0,200)});}}
  this.deliveryTracker.clear();this.lastGroups=[];
 }
 async groups(){
  if(this.mode==='simulacao')return [{id:'teste-alatus@g.us',name:'ALATUS | Grupo de teste (SIMULADO)',demo:true,permission:'permitido'},{id:'teste-parceiros@g.us',name:'Parceiros | Grupo de teste (SIMULADO)',demo:true,permission:'permitido'}];
  if(this.status!=='conectado'||!this.client)throw new Error('Conecte o WPPConnect primeiro.');
  const raw=typeof this.client.getAllGroups==='function'?await this.client.getAllGroups():await this.client.listChats({onlyGroups:true});
  const own=typeof this.client.getWid==='function'?await this.client.getWid():'';
  const groups=(raw||[]).map(c=>normalizeWppGroup(c,jid(own))).filter(Boolean)
   .sort((a,b)=>a.name.localeCompare(b.name,'pt-BR'));
  this.lastGroups=groups;return groups;
 }
 async prepareImage(imagePath){
  if(this.mode==='simulacao')return imagePath;
  const file=path.resolve(imagePath);
  if(path.dirname(file)!==path.resolve(DIR.images))throw new Error('Imagem fora da pasta de cargas.');
  const stat=await fs.promises.stat(file);
  if(!stat.isFile()||stat.size<16||stat.size>8_000_000)throw new Error('Imagem fora do limite para envio.');
  return file;
 }
 async send(groupId,imagePath,caption){
  if(this.mode==='simulacao'){await delay(50);return {simulated:true,messageId:`sim-${randomUUID()}`};}
  if(this.status!=='conectado'||!this.client)throw Object.assign(new Error('WPPConnect desconectado.'),{notSubmitted:true});
  const group=this.lastGroups.find(g=>g.id===groupId);
  if(!group)throw Object.assign(new Error('Grupo nao consta na lista verificada.'),{notSubmitted:true});
  if(group.permission==='sem_permissao')throw Object.assign(new Error('Somente administradores enviam mensagens neste grupo.'),{notSubmitted:true,skipGroup:true,errorKind:'group_permission'});
  const file=await this.prepareImage(imagePath);
  // API documentada: sendImage(to,filePath,filename,caption); nao repetir em caso de excecao ambigua.
  const result=await this.client.sendImage(groupId,file,path.basename(file),typeof caption==='string'?caption:'');
  const id=msgId(result?.id);
  if(!id)throw new Error('WPPConnect nao confirmou ID da imagem. Resultado incerto; confira o grupo.');
  const receipt=this.deliveryTracker.observe(groupId,id,wppAckStatus(result.ack));
  return {simulated:false,messageId:id,deliveryStatus:receipt?.deliveryStatus||'aguardando_servidor'};
 }
 getDeliveryStatus(groupId,messageId){return this.deliveryTracker.get(groupId,messageId);}
 async resetSession(){
  if(this.mode!=='real')throw new Error('Funcao disponivel apenas no modo real.');
  if(this.startPromise)throw new Error('Aguarde o pareamento terminar ou feche e reabra o aplicativo antes de trocar o numero.');
  ++this.generation;await this._closeClient();
  const backup=path.join(DIR.data,'wppconnect-backup-'+new Date().toISOString().replace(/[:.]/g,'-')+'-'+process.pid);
  if(fs.existsSync(this.root))fs.renameSync(this.root,backup);
  this.status='desconectado';this.connectedNumber=null;this.qr=null;
  audit('wppconnect_sessao_arquivada',{backupCreated:fs.existsSync(backup)});
  return this.connect();
 }
 async shutdown(){
  this.shuttingDown=true;++this.generation;
  await this._closeClient();this.status='desconectado';this.qr=null;this.qrCreatedAt=null;
  audit('wppconnect_desconectado_ao_fechar');
 }
}
