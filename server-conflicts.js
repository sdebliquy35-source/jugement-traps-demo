/* Local display only: the existing deployment refresh carries this observation. */
(() => {
 'use strict';
 let previous='';
 function update(state){
  const box=document.getElementById('server-conflict');if(!box)return;
  const active=!!(state?.enabled&&state.conflict);
  if(!active){box.hidden=true;previous='';return;}
  const servers=Array.isArray(state.servers)?state.servers:[];
  const signature=JSON.stringify([state.sameIdentity,servers]);
  if(signature===previous&&!box.hidden)return;
  previous=signature;
  const list=document.getElementById('server-conflict-computers');list.replaceChildren();
  for(const server of servers){
   const row=document.createElement('li');
   const addresses=(server.addresses||[]).map(a=>a.host+(a.port!==8765?':'+a.port:'')).join(' / ');
   row.textContent=(server.local?'Ce PC : ':'')+(server.name||'Serveur Jugement')+(addresses?' · '+addresses:'');
   list.append(row);
  }
  document.getElementById('server-conflict-identity').hidden=!state.sameIdentity;
  box.hidden=false;
 }
 window.JugementServerConflicts={update};
})();
