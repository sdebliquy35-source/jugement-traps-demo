'use strict';
let deploymentState=null,roleDialog=null;
// Display hint only: association and replica checks still use the complete UUID.
function receiverReference(id){if(typeof id!=='string'||!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id))return '';const hex=id.replaceAll('-','').toUpperCase();return 'JGT-'+hex.slice(0,4)+'-'+hex.slice(4,8);}
async function deploymentCommand(data){return courseCommand('/api/deployment',data);}
function jaProgress(s){
 if(s.role!=='ja')return {text:'',waiting:false};
 let text=s.online?'Connecté au Serveur Jugement':s.paired?'Liaison au Serveur Jugement en cours':'En attente d’association au Serveur Jugement';
 if(s.error)text='Liaison interrompue · '+s.error;
 else if(s.pending)text+=' · Copie des données en cours';
 else if(s.paired&&!s.online&&!s.replicated)text+=' · Première copie en préparation';
 if(s.assetsPending)text+=' · '+(s.online&&!s.error?'Téléchargement des audios'+(s.lazyArchives?' de la course active':' / archives')+' en cours':'Audios'+(s.lazyArchives?' de la course active':' / archives')+' à télécharger')+' · '+s.assetsPending+' fichier(s) restant(s)';
 if(s.progress?.stage==='data')text+=' · Copie de la course active';
 if(s.progress?.total)text+=' · '+Math.min(100,Math.floor(100*s.progress.received/s.progress.total))+' % du fichier';
 if(s.activeReady)text+=' · Course active complète · prête pour reprise';
 if(s.changeFeed&&s.replicaConfirmed)text+=' · Copie enregistrée sur ce JA et confirmée au Serveur';
 if(s.catalogError)text+=' · '+s.catalogError;
 if(s.lastSync)text+=' · Dernière copie : '+new Date(s.lastSync).toLocaleString('fr-FR');
 return {text,waiting:!s.error&&!!s.paired&&(!s.online||!!s.pending||!!s.assetsPending||s.progress?.stage==='data')};
}
async function refreshDeployment(){
 try{const r=await fetch('/api/deployment',{cache:'no-store'});if(!r.ok)return;deploymentState=await r.json();
  window.JugementServerConflicts?.update(deploymentState.serverConflicts);
  const s=deploymentState;if(!printing&&titleBeforePrint===null)document.title=new URLSearchParams(location.search).get('tableau')==='chronos'?'Liste des chronos · '+(s.role==='ja'?'Juge Arbitre':'Jugement'):new URLSearchParams(location.search).get('tableau')==='penalites'?'Tableau des pénalités · '+(s.role==='ja'?'Juge Arbitre':'Jugement'):s.role==='server'?'Serveur Jugement':s.role==='ja'?'Jugement · Juge Arbitre':'Jugement · Choix du poste';document.querySelector('header h1').textContent=document.title;document.body.classList.toggle('role-ja',s.role==='ja');document.body.classList.toggle('role-setup',s.role==='setup');
  if(s.role==='ja')$('connection').textContent=s.replicated?'● Copie locale disponible':'● Aucune course copiée';
  $('deployment-role').textContent=s.role==='server'?'Serveur Jugement':s.role==='ja'?'Poste Juge Arbitre':'Choisir le rôle de ce poste';
  window.jaHasCopy=!!s.replicated;
  if($('compet-settings'))$('compet-settings').hidden=s.role!=='server';window.PenaltyTables?.refreshRole();
  window.jaOffline=s.role==='ja'&&!s.online;$('open-protection').disabled=!!viewArchive||window.jaOffline;$('open-protection').title=window.jaOffline?'La levée nécessite une connexion au Serveur Jugement':'';
  $('deployment-bar').classList.toggle('offline',s.role==='ja'&&!s.online);
  $('deployment-state').textContent=s.role==='server'?'Réception des téléphones · gestion centrale des courses':s.role==='setup'?'Choix mémorisé après validation':
   jaProgress(s).text;
  const progress=jaProgress(s);$('deployment-state').classList.toggle('is-waiting',progress.waiting);$('deployment-state').setAttribute('aria-busy',String(progress.waiting));
  $('deployment-state').title=s.error||s.source;
  const reference=receiverReference(s.role==='ja'?s.sourceReceiverId:s.receiverId);if(reference)$('deployment-state').textContent+=' · '+(s.role==='ja'?'Serveur associé : ':'Référence : ')+reference;
  if(s.role==='server'&&s.jaSync?.clients?.length){const clients=[...s.jaSync.clients].sort((a,b)=>(b.confirmedAt||0)-(a.confirmedAt||0)),copy=clients.find(c=>c.current)||clients[0];$('deployment-state').textContent+=' · JA : '+(copy.current?'copie complète confirmée':'dernière copie confirmée, actualisation en cours');$('deployment-state').title+=' · Confirmation JA : '+new Date(copy.confirmedAt).toLocaleString('fr-FR');}
  if(s.role==='ja'){const empty=document.querySelector('#sheets .empty');if(empty){const title=empty.querySelector('h2');if(title)title.textContent='Aucune fiche dans la copie locale';for(const p of empty.querySelectorAll('p'))p.hidden=true;}}
  if((s.role==='setup'||!s.roleConfirmed)&&!roleDialog)deploymentDialog(true);
 }catch(e){$('deployment-bar').classList.add('offline');$('deployment-state').textContent='Application locale indisponible';}
}
function deploymentDialog(first=false){
 if(roleDialog){roleDialog.showModal();return;}
 const s=deploymentState,d=dialogShell(first?'Choisir le rôle de cet ordinateur':'Poste et connexion');roleDialog=d;d.classList.add('deployment-dialog');
 d.addEventListener('close',()=>{if(roleDialog===d)roleDialog=null;});if(first&&!s.roleConfirmed)d.addEventListener('cancel',e=>e.preventDefault());
 const localReference=receiverReference(s.receiverId);if(localReference)d.append(el('p','Référence de cette instance : '+localReference,'receiver-reference'));
 if(s.role==='server'&&localReference)d.append(el('p','Sur les téléphones déjà rattachés, ouvrir « i » pour comparer la référence du serveur recherché. Un nom de course identique ne garantit pas la même instance.'));
 if(s.role==='ja'){const sourceReference=receiverReference(s.sourceReceiverId);if(sourceReference)d.append(el('p','Serveur associé : '+sourceReference,'receiver-reference'));}
 if(first){
  d.append(el('p','Une seule installation reçoit les téléphones : le Serveur Jugement. Le poste JA conserve une copie locale et reste consultable sans le serveur.'));
  const server=el('button','Serveur Jugement','role-choice'),ja=el('button','Poste Juge Arbitre','role-choice');
  server.onclick=async()=>{try{await deploymentCommand({action:'configure',role:'server'});d.close();await refreshDeployment();}catch(e){sessionError(d,e);}};
  ja.onclick=async()=>{try{await deploymentCommand({action:'configure',role:'ja',confirmation:'UTILISER CE POSTE COMME JA'});roleDialog=null;d.close();await refreshDeployment();deploymentDialog();}catch(e){sessionError(d,e);}};
  d.append(server,ja);
 }else if(s.role==='server'){
  d.append(el('p','Ce poste est le Serveur Jugement. Les téléphones continuent à lui envoyer leurs données une seule fois.'));
  const show=el('button','Afficher le code d’association du poste JA'),box=el('div',undefined,'pairing-code');
  show.onclick=async()=>{try{const result=await deploymentCommand({action:'pairing'});box.replaceChildren();const code=el('input');code.readOnly=true;code.value=result.code;code.classList.add('six-digit-code');code.setAttribute('aria-label','Code d’association JA');code.onclick=()=>code.select();box.append(el('p','Sur le poste JA : saisir ces six chiffres. Code valable cinq minutes, pour une seule association. Si nécessaire, indiquer l’adresse réseau de ce PC.'),code);code.select();}catch(e){sessionError(d,e);}};d.append(show,box);const change=el('button','Changer le rôle de ce poste');change.onclick=()=>{roleDialog=null;d.close();deploymentDialog(true);};d.append(el('p','Pour convertir une copie de cette installation en poste JA, choisir son rôle. Une sauvegarde de la base sera conservée avant toute réplication.'),change);
 }else{
  const back=el('button','Revenir à la vue Serveur Jugement','demo-return-server');back.onclick=async()=>{back.disabled=true;try{await deploymentCommand({action:'configure',role:'server'});d.close();await refreshDeployment();await refreshSession();}catch(e){sessionError(d,e);back.disabled=false;}};d.append(el('p','Démonstration : les deux vues utilisent les mêmes données fictives. Le changement de vue ne réinitialise pas la course.'),back);
  d.append(el('p','La course active est copiée intégralement. Les anciennes courses sont listées ; leurs fiches se téléchargent à la demande. Seuls les éléments déjà téléchargés restent consultables sans le Serveur Jugement. Les levées de protection nécessitent sa connexion ; elles ne sont jamais mises en attente pour un envoi ultérieur.'));
  const address=el('input');address.placeholder='IP du serveur · ex. 192.168.1.52';let savedAddress=s.source||'';try{if(savedAddress)savedAddress=new URL(savedAddress).hostname.replace(/^\[|\]$/g,'');}catch(e){}address.value=savedAddress;
  const key=el('input');key.type='text';key.inputMode='numeric';key.maxLength=6;key.pattern='[0-9]{6}';key.autocomplete='one-time-code';key.placeholder='6 chiffres';key.oninput=()=>key.value=key.value.replace(/[^0-9]/g,'').slice(0,6);
  for(const [text,input] of [['Adresse IP du Serveur Jugement',address],['Code d’association',key]]){const label=el('label',text);label.append(input);d.append(label);}
  d.append(el('p','Indiquer uniquement l’IP du serveur. Laisser vide pour rechercher automatiquement le serveur.'));
  const pair=el('button','Associer et répliquer','activate-course'),pairStatus=el('p',undefined,'ja-pair-progress');pairStatus.setAttribute('role','status');pair.onclick=async()=>{pair.disabled=true;pairStatus.textContent='Association au Serveur en cours… La première copie peut prendre du temps. Vous pourrez suivre son avancement dans le bandeau.';pairStatus.setAttribute('aria-busy','true');try{const source=s.source&&address.value.trim()===savedAddress?s.source:address.value;await deploymentCommand({action:'configure',role:'ja',source,code:key.value});d.close();await refreshDeployment();}catch(e){pairStatus.textContent='Association non terminée : '+e.message;sessionError(d,e);}finally{pair.disabled=false;pairStatus.setAttribute('aria-busy','false');}};d.append(pair,pairStatus);
  if(!s.paired&&!s.replicated){
   d.append(el('p','Ce poste n’a été associé à aucun autre serveur et n’a reçu aucune copie. Sa base locale est conservée.'));
   const back=el('button','Revenir au mode Serveur Jugement','activate-course');
   back.onclick=async()=>{if(!confirm('Revenir au mode Serveur Jugement avec la base locale conservée ? La liaison CompetFFCK ne sera pas réactivée automatiquement.'))return;back.disabled=true;try{await deploymentCommand({action:'configure',role:'server',confirmation:'REVENIR COMME SERVEUR JUGEMENT'});d.close();await refreshDeployment();}catch(e){sessionError(d,e);back.disabled=false;}};
   d.append(back);
  }
  if(s.replicated){
   const advanced=el('details'),summary=el('summary','Secours : reprendre comme Serveur Jugement');advanced.append(summary,el('p','Uniquement après l’arrêt définitif de l’ancien serveur. La dernière copie locale sera utilisée. Aucun ancien résultat ne sera renvoyé à Manager. Les téléphones doivent retrouver ce PC ; vérifiez leur connexion avant de reprendre la course.'));
   if(s.assetsPending||s.pending||!s.activeReady)advanced.append(el('p','Copie de la course active incomplète : attendre la fin des données et des audios avant la reprise. Les archives ne sont pas nécessaires.','protection-warning'));
   const agree=el('input');agree.type='checkbox';const label=el('label','Je confirme que l’ancien Serveur Jugement est arrêté et ne sera pas relancé.','reset-confirm');label.prepend(agree);advanced.append(label);
   const text=el('input');text.placeholder='Saisir REPRENDRE';advanced.append(text);const go=el('button','Reprendre comme Serveur Jugement','new-race');go.disabled=true;const change=()=>go.disabled=!agree.checked||text.value!=='REPRENDRE'||(s.lazyArchives&&!s.activeReady);agree.onchange=change;text.oninput=change;
   go.onclick=async()=>{go.disabled=true;try{await deploymentCommand({action:'promote',oldServerStopped:agree.checked,confirmation:'REPRENDRE COMME SERVEUR JUGEMENT'});d.close();await refreshDeployment();}catch(e){sessionError(d,e);change();}};advanced.append(go);d.append(advanced);
  }
 }
 if(!first||s.roleConfirmed){const close=el('button',s.role==='ja'?'Fermer · consulter la copie locale':'Fermer','zoom-close');close.onclick=()=>d.close();d.append(close);outsideChronoClose(d);}
 d.showModal();
}
$('deployment-settings').onclick=()=>deploymentDialog();
refreshDeployment();setInterval(refreshDeployment,3000);
