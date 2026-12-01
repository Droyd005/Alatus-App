// Regras de permissão compartilhadas, independentes do provedor de mensagens.
function stableJid(value){
 const match=String(value||'').match(/^([^@:]+)(?::\d+)?@([^@]+)$/);
 return match?`${match[1]}@${match[2]}`:null;
}
export function groupPostingPermission(metadata,identity=[]){
 if(!metadata?.announce)return {status:'permitido',reason:'grupo_aberto'};
 const ownIds=new Set(identity.map(stableJid).filter(Boolean));
 const participant=(metadata.participants||[]).find(p=>
  [p.id,p.phoneNumber,p.lid].map(stableJid).some(id=>id&&ownIds.has(id)));
 if(!participant)return {status:'desconhecido',reason:'identidade_nao_correspondida'};
 const admin=participant.admin==='admin'||participant.admin==='superadmin'||
  participant.isAdmin===true||participant.isSuperAdmin===true;
 return admin?{status:'permitido',reason:'administrador'}:
  {status:'sem_permissao',reason:'somente_administradores'};
}
