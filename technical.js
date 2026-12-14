/* Technical state is a current view, not an acknowledged alert list. */
'use strict';
(function(){
 let current=null,detail=null,staleReport=false,expiry=null;
 const names={manager:'Manager',judgment:'Jugement',signals:'Signalements',audio:'Audios'};
 const role={slalom:'Slalom',cross:'KCross',start:'Chrono départ',finish:'Chrono arrivée',ja:'Juge Arbitre'};
 const age=n=>n==null?'Inconnu':n<1000?'À l’instant':Math.floor(n/1000)+' s';
 function channel(c){if(c?.enabled===false)return 'Non utilisé · envoi depuis Jugement uniquement';if(!c?.available)return 'Inconnu';return (c.pending?c.pending+' en attente':'Aucun en attente')+(c.unknown?' · '+c.unknown+' historique(s) sans accusé':'');}
 function battery(phone){const b=phone.battery;if(!b)return 'Non communiqué';return (b.charging?'⚡ ':'▱ ')+b.percent+' % · '+(b.full?'Chargée':b.charging?'En charge':b.charging===false?'Sur batterie':'Charge non communiquée')+(phone.ageMs>=10000?' · dernier état reçu':'');}
 function receive(data){current=data||null;staleReport=false;if(expiry!==null&&typeof clearTimeout==='function')clearTimeout(expiry);if(data&&typeof setTimeout==='function')expiry=setTimeout(stale,10000);const count=data?.anomalies||0,heading=document.querySelector('.course-tools>summary');if(heading){let warning=heading.querySelector('.control-alert-indicator');if(!warning){warning=el('span','⚠︎','control-alert-indicator');heading.append(warning);}warning.hidden=!count;warning.setAttribute('aria-label',count+' élément'+(count>1?'s':'')+' à vérifier');warning.title=count+' élément'+(count>1?'s':'')+' à vérifier'+' dans le contrôle des téléphones';}paintSummary();const b=$('control-phones');if(!b)return;b.textContent='Contrôle des téléphones'+(count?' · '+count+' à vérifier':'');b.classList.toggle('technical-warning',count>0);b.title=data?'Batteries, transmissions et diagnostic · dernier bilan : '+new Date(data.at).toLocaleTimeString('fr-FR'):'Batteries, transmissions et diagnostic';}

 // Fixed arcs use the same modern Wi-Fi shape as the approved proposal.
 const wifiIcon='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M2 8.82a15 15 0 0 1 20 0M5 12a10 10 0 0 1 14 0M8.5 15.5a5 5 0 0 1 7 0"/><circle cx="12" cy="19" r="1" fill="currentColor" stroke="none"/></svg>';
 function wifi(phone){
  if(staleReport)return {tone:'gray',label:'Bilan à actualiser',detail:'Lecture de Jugement interrompue : aucune conclusion sur le Wi-Fi des téléphones'};
  if(phone?.kind==='ja'&&(phone.ageMs==null||phone.ageMs>=10000))return {tone:'gray',label:'Juge Arbitre en pause',detail:'La consultation JA peut être suspendue sans alerte de contact'};
  if(phone?.wifi)return phone.wifi;
  const n=phone?.ageMs;
  return n==null?{tone:'gray',label:'Non communiqué',detail:'Mesure Wi-Fi absente'}:n>=30000?{tone:'red',label:'Contact perdu',detail:'Cause indéterminée ; signal actuel inconnu'}:n>=10000?{tone:'orange',label:'Contact en retard',detail:'Signal actuel inconnu'}:{tone:'gray',label:'Non communiqué',detail:'Ce téléphone ne communique pas de mesure Wi-Fi'};
 }
 function badge(node,state,iconOnly=false){
  node.className=(iconOnly?'control-wifi-indicator':'phone-wifi-line')+' wifi-'+state.tone;
  if(!node.wifiIcon){const icon=el('span',undefined,'wifi-symbol');icon.innerHTML=wifiIcon;node.append(icon);node.wifiIcon=icon;if(!iconOnly){node.wifiText=el('span');node.append(node.wifiText);}}
  if(node.wifiText)node.wifiText.textContent=state.label;
  const text='Wi-Fi : '+state.label+(state.detail?' · '+state.detail:'');node.title=text;node.setAttribute('aria-label',text);node.setAttribute('role','img');
 }
 function paintContact(cell,phone,text){
  if(!cell.contactText){cell.replaceChildren();cell.contactText=el('span',undefined,'phone-contact-text');cell.wifiLine=el('span');cell.append(cell.contactText,cell.wifiLine);}
  cell.contactText.textContent=text;cell.wifiLine.wifiRetired=false;cell.wifiLine.wifiPhone=phone;badge(cell.wifiLine,wifi(phone));
 }
 function invalidateContacts(root){for(const c of root.querySelectorAll('.phone-antenna')){c.antennaRetired=true;c.textContent='Bilan d’une autre course';}for(const node of root.querySelectorAll('.phone-wifi-line')){node.wifiRetired=true;badge(node,{tone:'gray',label:'Bilan d’une autre course',detail:'Fermer cette consultation et ouvrir le contrôle de la course active'});}}
 function paintAntenna(cell,phone){const a=phone?.antenna||{label:'Non communiquée'};cell.className='phone-antenna';cell.antennaRetired=false;cell.antennaPhone=phone;cell.textContent=(staleReport?'Dernier bilan : ':'')+a.label+(a.bssid?'\n'+a.bssid:'');cell.title=a.detail||'';}
 function aggregate(data){
  if(staleReport)return {tone:'gray',label:'bilan à actualiser',detail:'Lecture interrompue ; ce n’est pas un diagnostic de panne radio'};
  const phones=(data?.phones||[]).filter(p=>p.kind!=='ja'),counts={red:0,orange:0,gray:0,green:0};
  for(const p of phones)counts[wifi(p).tone]++;
  const tone=counts.red?'red':counts.orange?'orange':counts.gray?'gray':phones.length?'green':'gray';
  const parts=[];if(counts.red)parts.push(counts.red+' contact(s) perdu(s)');if(counts.orange)parts.push(counts.orange+' signal(s) dégradé(s) ou contact(s) en retard');if(counts.gray)parts.push(counts.gray+' mesure(s) indisponible(s) ou à confirmer');if(counts.green)parts.push(counts.green+' signal(s) correct(s)');
  return {tone,label:parts.join(' · ')||'aucun téléphone suivi',detail:'Indice de signal ; les alertes générales restent indépendantes'};
 }
 function paintSummary(){const heading=document.querySelector('.course-tools>summary');if(!heading)return;let node=heading.querySelector('.control-wifi-indicator');if(!node){node=el('span');heading.append(node);}badge(node,aggregate(current),true);}
 function stale(){staleReport=true;paintSummary();for(const c of document.querySelectorAll?.('.phone-antenna')||[])if(!c.antennaRetired)paintAntenna(c,c.antennaPhone);for(const node of document.querySelectorAll?.('.phone-wifi-line')||[])if(!node.wifiRetired)badge(node,wifi(node.wifiPhone));}
 function closeOutside(d){d.addEventListener('click',e=>{if(e.target!==d)return;const r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close();});}
 function details(phone){
  if(detail)detail.close();detail=el('dialog',undefined,'technical-details');const d=detail;d.append(el('h2',(phone.post?'Poste '+phone.post:phone.displayPost||role[phone.kind]||'Téléphone')+' · '+(phone.judge||phone.deviceName||phone.device.slice(0,8))),el('p','Téléphone '+(phone.deviceName||phone.device.slice(0,8))+' · identifiant '+phone.device+' · APK '+phone.version));
  const antenna=phone.antenna||{label:'Non communiquée'};d.append(el('p','Antenne : '+antenna.label+(antenna.bssid?' · '+antenna.bssid:'')+(antenna.detail?' · '+antenna.detail:'')));const signal=wifi(phone);d.append(el('p','Wi-Fi : '+signal.label+(signal.detail?' · '+signal.detail:''),'wifi-details'));
  d.append(el('p','État batterie : '+battery(phone),'battery-state'));for(const issue of phone.issues||[])d.append(el('p',issue.text,issue.level==='error'?'technical-error':'technical-attention'));
  for(const [name,label]of Object.entries(names)){const c=phone.channels[name];if(c?.enabled===false)continue;d.append(el('h3',label+' · '+channel(c)));for(const item of c?.items||[])d.append(el('p',(item.bib?'Dossard '+item.bib+' · ':'')+(item.gates?.length?((item.kind||phone.kind)==='cross'?'Contrôles ':'Portes ')+item.gates.map(g=>(item.kind||phone.kind)==='cross'?(g===26?'E':g===27?'S':g):g).join(', ')+' · ':'')+(role[item.kind]||item.kind||'')+(item.revision?' · révision '+item.revision:'')));if(c?.more)d.append(el('p','D’autres éléments sont en attente ; ce détail est limité aux premiers éléments.'));if(name==='signals'&&c)d.append(el('p',c.incoming+' changement(s) à recevoir · '+c.outgoing+' déclaration(s) à confirmer'));}
  d.append(el('p','Ce détail conserve le bilan à son ouverture. Les mises à jour continuent dans la liste.'));const close=el('button','Fermer','zoom-close');close.onclick=()=>d.close();d.append(close);d.onclose=()=>{d.remove();if(detail===d)detail=null;};closeOutside(d);document.body.append(d);d.showModal();
 }
 window.TechnicalView={receive,battery,wifi,paintContact,paintAntenna,invalidateContacts,aggregate,stale,closeDetails:()=>{if(detail)detail.close();},openPhone:device=>{const phone=current?.phones?.find(p=>p.device===device);if(phone)details(phone);}};
})();
