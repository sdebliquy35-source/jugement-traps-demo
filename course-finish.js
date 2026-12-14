/* Manual race ending: additive UI, no replacement of existing course actions. */
(()=>{
 'use strict';
 const panel=document.querySelector('.course-admin-actions');
 const button=el('button','⚑ Terminer la course','course-finish-button');
 button.id='finish-course';panel.append(button);
 const css=el('style');css.textContent=`.course-finish-button{width:100%;min-height:44px;background:#183d55;color:white}.finish-review{width:min(1050px,95vw);max-height:92vh;overflow:auto}.finish-review .finish-list{overflow:auto;max-height:48vh}.finish-review table{width:100%;border-collapse:collapse}.finish-review td,.finish-review th{padding:8px;border:1px solid #91a5b3;text-align:left}.finish-review small{display:block;margin-top:4px;color:#536979}.finish-review td{vertical-align:top}.finish-review input[type=checkbox]{width:24px;height:24px}.finish-review .finish-previews{display:flex;gap:12px;flex-wrap:wrap}.finish-previews>.gate{width:190px}.finish-review .finish-summary{white-space:pre-wrap;overflow-wrap:anywhere}.finish-review .finish-state{padding:12px;background:#fff0d8;color:#653d00;border-radius:8px}`;document.head.append(css);
 let busy=false;
 const api=(action,data={})=>sessionCommand(action,data);
 const label=s=>{button.textContent=s.finished?'⚑ Course terminée · Réceptions à examiner':'⚑ Terminer la course';button.title=s.finished?'Terminée le '+new Date(s.finished.finishedAt).toLocaleString('fr-FR'):'';};
 let markerRace='';
 const visibility=()=>{button.hidden=document.body.classList.contains('role-ja')||document.body.classList.contains('role-setup');button.disabled=!!viewArchive;const id=typeof sessionState==='undefined'?'':sessionState?.active?.id;if(!button.hidden&&id&&id!==markerRace){markerRace=id;api('finish-status').then(s=>{if(markerRace===s.race)label(s);}).catch(()=>{markerRace='';});}};
 new MutationObserver(visibility).observe(document.body,{attributes:true,attributeFilter:['class']});
 document.getElementById('course-select').addEventListener('change',visibility);visibility();
 function describe(item){
  const p=item.payload||{};
  if(item.channel==='audio')return 'Fichier audio · '+p.bytes+' octets · l’accord autorise sa réception complète.';
  if(item.channel==='control')return ({absent:'Absence',capsize:'Dessalage','clear-absence':'Annulation d’absence','clear-capsize':'Annulation de dessalage','reset-signals':'Remise à zéro des signalements'})[p.action]||'Signalement';
  if(item.channel==='result'&&p.kind!=='cross')return (p.kind==='start'?'Départ':'Arrivée')+' · mesure '+p.time;
  return (p.gates||p.points||p.entries||[]).map(g=>'Porte '+g.gate+' : '+(g.penalty??g.value)+(g.notes?' · '+g.notes:'')).join(' ; ');
 }
 function summary(item){
  if(!item.family)return describe(item);
  if(item.family==='audio')return 'Fichier audio à examiner';
  if(item.family==='signal')return describe({channel:'control',payload:item.latest});
  if(item.family==='start'||item.family==='finish')return describe({channel:'result',payload:item.latest});
  const lines=(item.preview||[]).map(g=>{
   const value=v=>v.cleared?'effacement demandé':String(v.value);
   let text=(item.family==='cross'&&g.zone==='start'?'START':item.family==='cross'&&g.zone==='roll'?'E':'Porte '+g.gate)+' : '+(g.conflict?'à vérifier ('+g.alternatives.map(value).join(' / ')+')':value(g));
   if(g.notes||g.drawing)text+=' · justification présente';if(g.audio)text+=' · audio';return text;
  });
  if(item.audioFiles)lines.push('Audio associé : '+item.audioFiles);
  return lines.join(' ; ')||'Données à examiner';
 }
 button.onclick=async()=>{
  if(busy)return;busy=true;let state;
  try{state=await api('finish-status',{grouped:true});}catch(e){busy=false;const d=dialogShell('Fin de course');sessionError(d,e);const c=el('button','Fermer','zoom-close');c.onclick=()=>d.close();d.append(c);d.showModal();return;}
  busy=false;const current=state.race;
  const d=dialogShell('Fin de course · '+(state.label||'Sans libellé'));d.classList.add('finish-review');
  const content=el('div');d.append(content);
  const checked=new Map(),versions=new Map(),changed=new Set();let polling=false,reviewing=false,timer,lastList=null;
  const close=el('button','Fermer','zoom-close');close.onclick=()=>d.close();d.append(close);
  d.addEventListener('close',()=>clearInterval(timer));
  const hint=el('p','Actualisation automatique toutes les 2 secondes · aucune acceptation automatique.','finish-auto-state');
  async function refresh(force=false,offset=state.offset||0){
   if(polling||reviewing||!d.open)return;polling=true;
   try{const s=await api('finish-status',{grouped:true,offset,...(!force?{cursor:state.cursor}:{})});
    if(!d.open||reviewing)return;
    if(s.race!==current){clearInterval(timer);checked.clear();hint.textContent='La course a changé : fermez cette fenêtre puis ouvrez la course voulue.';for(const b of content.querySelectorAll('button,input'))b.disabled=true;return;}
    hint.textContent='Actualisation automatique toutes les 2 secondes · aucune acceptation automatique.';
    if(!s.unchanged)render(s);
   }catch(e){if(d.open)hint.textContent='Actualisation interrompue : '+e.message+' · nouvel essai automatique.';}
   finally{polling=false;}
  }
  async function details(item){
   try{
    const response=await api('finish-status',{grouped:true,detail:item.id});if(!d.open)return;
    const detail=response.detail,view=dialogShell('Données retardées · '+(detail.bib?'dossard '+detail.bib:'audio'));
    view.append(el('p',summary(detail),'finish-summary'),el('p',detail.count+' transmission(s) regroupée(s). Dernier état reçu, contrôles à l’acceptation.'));
    for(const original of detail.items){
     const block=el('details'),title=el('summary',new Date(original.receivedAt).toLocaleString('fr-FR')+' · '+({sheet:'Fiche',penalty:'Pénalité prioritaire',result:'Résultat',control:'Signalement',audio:'Audio'}[original.channel]||original.channel)+(original.revision?' · révision '+original.revision:''));block.append(title);
     block.append(el('p',describe(original),'finish-summary'),el('p','Origine : '+(original.payload.device||'fichier audio')+' · référence '+(original.payload.id||original.payload.audio||'')));
     if(original.error)block.append(el('p','Acceptation refusée : '+original.error,'protection-warning'));
     const previews=el('div',undefined,'finish-previews');for(const gate of original.payload.gates||[])previews.append(drawGate({gate,event:original.payload}));block.append(previews);view.append(block);
    }
    const c=el('button','Fermer','zoom-close');c.onclick=()=>view.close();view.append(c);view.showModal();
   }catch(e){sessionError(d,e);await refresh(true);}
  }
  function render(s){
   state=s;const scroll=lastList?.scrollTop||0;content.replaceChildren();label(s);
   if(!s.finished){
    content.append(el('p','Seule cette confirmation termine la course. Une déconnexion ou un redémarrage ne la termine pas. Les nouvelles données reçues après confirmation demanderont votre acceptation.'));
    content.append(el('p','La clôture prend effet après l’écriture en cours, sans attendre le vidage des files. Les transmissions pas encore traitées restent conservées et demanderont votre acceptation. Les données, postes et parcours sont conservés ; les envois déjà validés vers CompetFFCK suivent leur procédure habituelle.'));
    const label=el('label','Écrire TERMINER pour confirmer'),input=el('input');input.autocomplete='off';label.append(input);content.append(label);
    const go=el('button','Terminer cette course','danger');go.disabled=true;input.oninput=()=>go.disabled=input.value!=='TERMINER';
    go.onclick=async()=>{go.disabled=true;try{await api('finish-course',{race:current,confirmation:'TERMINER LA COURSE'});await refresh(true);}catch(e){sessionError(d,e);go.disabled=input.value!=='TERMINER';}};content.append(go);return;
   }
   for(const item of s.items){
    if(versions.has(item.id)&&versions.get(item.id)!==item.fingerprint)changed.add(item.id);
    if(checked.has(item.id)&&checked.get(item.id)!==item.fingerprint)checked.delete(item.id);
    versions.set(item.id,item.fingerprint);
   }
   const present=new Set(s.items.map(i=>i.id));for(const id of checked.keys())if(!present.has(id))checked.delete(id);
   content.append(el('p','Course terminée le '+new Date(s.finished.finishedAt).toLocaleString('fr-FR')+' · les nouvelles données nécessitent une acceptation.','finish-state'),hint);
   const refreshButton=el('button','↻ Actualiser maintenant');refreshButton.setAttribute('data-native-icon','true');refreshButton.onclick=()=>refresh(true);content.append(refreshButton);
   if(!s.items.length){content.append(el('p','Aucune donnée en attente d’acceptation.'));return;}
   const list=el('div',undefined,'finish-list'),table=el('table'),head=el('tr');lastList=list;
   for(const title of ['Choisir','Dernière réception','Dossard','Poste / juge','Dernier état reçu','Consulter'])head.append(el('th',title));table.append(head);list.append(table);content.append(list);list.scrollTop=scroll;
   if(s.total>s.items.length){const nav=el('div'),prev=el('button','← Précédentes'),next=el('button','Suivantes →');prev.disabled=!s.offset;next.disabled=s.offset+s.items.length>=s.total;for(const [b,offset]of [[prev,Math.max(0,s.offset-100)],[next,s.offset+100]])b.onclick=()=>{checked.clear();refresh(true,offset);};nav.append(prev,el('span',' '+(s.offset+1)+'–'+(s.offset+s.items.length)+' / '+s.total+' '),next);content.append(nav);}
   const all=el('input');all.type='checkbox';all.setAttribute('aria-label','Sélectionner toutes les lignes de cette page');head.children[0].append(all);const boxes=[];
   const accept=el('button','Accepter la sélection','activate-course');
   const update=()=>{all.checked=checked.size===s.items.length;accept.disabled=!checked.size;};
   all.onchange=()=>{checked.clear();for(const [box,item]of boxes){box.checked=all.checked;if(all.checked){checked.set(item.id,item.fingerprint);changed.delete(item.id);}}update();};
   for(const item of s.items){
    const row=el('tr'),cell=el('td'),box=el('input');box.type='checkbox';box.checked=checked.has(item.id);box.setAttribute('aria-label','Sélectionner le dossard '+(item.bib??'audio')+' '+(item.post||item.family));cell.append(box);boxes.push([box,item]);box.onchange=()=>{if(box.checked){checked.set(item.id,item.fingerprint);changed.delete(item.id);}else checked.delete(item.id);update();};
    const owner=[item.post?'Poste '+item.post:({start:'Chrono départ',finish:'Chrono arrivée',signal:'Signalement',audio:'Audio'}[item.family]||'Origine non renseignée'),...(item.names||[])].join(' · ');
    const summaryCell=el('td',summary(item),'finish-summary');if(changed.has(item.id))summaryCell.append(el('p','Données modifiées · vérifier avant de sélectionner','protection-warning'));
    if(item.errors?.length)summaryCell.append(el('p',item.errors.join(' ; '),'protection-warning'));
    row.append(cell,el('td',new Date(item.receivedAt).toLocaleString('fr-FR')),el('td',item.bib??'—'),el('td',owner),summaryCell);
    const detail=el('td'),show=el('button','Voir');show.onclick=()=>details(item);detail.append(show,el('small',item.count+' transmission(s)'));row.append(detail);table.append(row);
   }
   content.append(el('p','L’acceptation conserve les contrôles habituels et peut déclencher le transfert prévu vers CompetFFCK. Une ligne modifiée doit être sélectionnée à nouveau.'));
   accept.onclick=()=>{
    const selection=[...checked].map(([id,fingerprint])=>({id,fingerprint}));reviewing=true;
    const confirm=dialogShell('Accepter les données retardées ?');confirm.append(el('p','Accepter les données des '+selection.length+' ligne(s) sélectionnée(s) pour cette course ?'));
    const yes=el('button','Oui, accepter','activate-course'),no=el('button','Annuler','zoom-close');no.onclick=()=>confirm.close();
    confirm.addEventListener('close',()=>{reviewing=false;});
    yes.onclick=async()=>{yes.disabled=true;accept.disabled=true;try{
     const out=await api('finish-review',{race:current,groups:selection,confirmation:'ACCEPTER LES DONNEES RETARDEES'});confirm.close();checked.clear();if(d.open){render(out);if(out.results.some(r=>!r.accepted))sessionError(d,Error('Certaines données n’ont pas été acceptées : consulter les explications dans le tableau.'));}
    }catch(e){confirm.close();checked.clear();if(d.open){sessionError(d,e);await refresh(true);}}finally{reviewing=false;}};
    confirm.append(yes,no);confirm.showModal();
   };content.append(accept);update();
  }
  render(state);d.showModal();timer=setInterval(()=>{if(!d.open){clearInterval(timer);return;}if(state.finished)refresh();},2000);
 };
})();
