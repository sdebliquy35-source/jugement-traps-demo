'use strict';
let courseCatalog=[];
function archiveEventsUrl(){
 const base='/api/events'+(viewArchive?'?archive='+encodeURIComponent(viewArchive):'');
 const item=courseCatalog.find(c=>c.key===viewArchive);
 if(!viewArchive||!item?.remote)return base;
 const input=$('bib');if(!input.value.trim())return base;
 const bibs=(item.bibs||[]).filter(b=>rangeMatches(input,b));
 if(!bibs.length)throw Error('Aucun dossard de cette archive ne correspond à la sélection.');
 if(bibs.length>20)throw Error('Choisissez au maximum 20 dossards à consulter à la fois.');
 return base+'&bibs='+encodeURIComponent(bibs.join(','));
}
function archiveLoading(url){
 const status=$('archive-status');
 const timer=setTimeout(()=>{let current;try{current=archiveEventsUrl();}catch(e){return;}if(viewArchive&&courseCatalog.find(c=>c.key===viewArchive)?.remote&&current===url){status.textContent='Téléchargement des fiches demandées depuis le Serveur Jugement… La course active reste synchronisée.';status.setAttribute('aria-busy','true');}},1000);
 return ()=>{clearTimeout(timer);status.setAttribute('aria-busy','false');};
}
function archiveLoaded(data){
 if(!viewArchive)return;
 const item=courseCatalog.find(c=>c.key===viewArchive);if(!item?.remote)return;
 $('archive-status').textContent=data.archiveMessage||(data.archiveSelectionRequired?'Archive disponible à la demande : indiquez le ou les dossards dans « Trier, filtrer et imprimer » (20 maximum).':data.archiveCached?'Fiches demandées disponibles dans le cache local · la course active reste synchronisée.':'Fiches demandées téléchargées · la course active reste synchronisée.');
}

async function refreshCourses(){try{const r=await fetch('/api/courses',{cache:'no-store'});if(!r.ok)return;courseCatalog=await r.json();const active=courseCatalog.find(c=>c.active);if(active&&!window.Consultation?.catalogHeld())courseViewTitle();const select=$('course-select'),selected=viewArchive;if(window.Consultation?.catalogHeld())return;const catalogKey=JSON.stringify(courseCatalog);if(select.dataset.catalogKey===catalogKey){archiveControls();return;}select.dataset.catalogKey=catalogKey;select.replaceChildren();for(const c of courseCatalog){const option=el('option',(c.active?'● Active · ':'Archive · ')+(c.label||'Sans libellé')+' · '+(c.startedAt?new Date(c.startedAt).toLocaleString('fr-FR'):c.id.slice(0,8))+(c.active?'':' · '+c.sheets+' fiches'));option.value=c.key;select.append(option);}select.value=selected;archiveControls();}catch(e){console.warn(e);}}
function courseViewTitle(){
 const title=$('active-course-title'),course=viewArchive?courseCatalog.find(c=>c.key===viewArchive):courseCatalog.find(c=>c.active);
 const label=course?.label||(shownRace.id===course?.id?shownRace.label:'')||(viewArchive?'Course terminée':'Course sans libellé');
 if(!viewArchive){title.replaceChildren();title.textContent=label;return;}
 const text='Consultation · '+label+' · Retour à la course active';
 if(title.querySelector('button')?.getAttribute('aria-label')===text)return;
 const button=el('button',undefined,'archive-return');button.id='return-active-course';button.type='button';button.setAttribute('aria-label',text);
 const name=el('span','Consultation · '+label,'archive-return-name'),action=el('span','Retour à la course active','archive-return-action');
 const ns='http://www.w3.org/2000/svg',icon=document.createElementNS(ns,'svg'),path=document.createElementNS(ns,'path');icon.setAttribute('viewBox','0 0 24 24');icon.setAttribute('aria-hidden','true');icon.classList.add('archive-return-icon');path.setAttribute('d','M9 12V4a2 2 0 0 1 4 0v7l1-2a2 2 0 0 1 3 0l3 4v5l-3 4h-6l-6-8a2 2 0 0 1 3-2l1 1M4 4L2 2M4 8H1M7 2V0');icon.append(path);action.append(icon);button.append(name,action);button.onclick=()=>changeCourseView('',true);title.replaceChildren(button);
}
async function changeCourseView(key,returning=false){
 viewArchive=key;raceGeneration++;const generation=raceGeneration;
 window.Consultation?.resetView();window.PileView?.reset();
 const select=$('course-select');select.value=key;$('device').value='';$('judge').value='';
 if(returning){$('bib').value='';$('gate-filter').value='';$('state').value='all';$('function').value='';window.CoursePanels?.refreshFilters();}
 const target=courseCatalog.find(c=>key?c.key===key:c.active);
 version='';Consultation.receive({race:target||{},events:[],results:[],posts:{},control:{states:[],receipts:[],history:[],arrivals:[]}},applySnapshot,generation);archiveControls();if(target?.remote)$('filters-panel').open=true;
 let done=()=>{};
 try{const url=archiveEventsUrl();done=archiveLoading(url);const response=await fetch(url,{cache:'no-store'});const data=await response.json();if(!response.ok)throw Error(data.error||'Consultation indisponible');if(generation!==raceGeneration||url!==archiveEventsUrl())return;Consultation.receive(data,applySnapshot,generation,true);archiveLoaded(data);}
 catch(e){if(generation===raceGeneration){$('archive-status').textContent=e.message;$('connection').textContent='● Affichage à reconnecter';console.warn(e);}}
 finally{done();}
}
window.CourseNavigation={refreshTitle:courseViewTitle,eventsUrl:archiveEventsUrl,loading:archiveLoading,loaded:archiveLoaded};
function archiveControls(){courseViewTitle();const archived=!!viewArchive;$('course-reopen').hidden=!archived||!!courseCatalog.find(c=>c.active)?.coordinated||courseCatalog.find(c=>c.key===viewArchive)?.remote===true;$('course-label').disabled=archived;if(!archived||!courseCatalog.find(c=>c.key===viewArchive)?.remote)$('archive-status').textContent=archived?'Consultation d’archive · la course active continue de recevoir les fiches':'';$('new-race').disabled=archived;$('recover-phone-data').disabled=archived;}
$('course-select').addEventListener('change',()=>changeCourseView($('course-select').value));
async function courseCommand(path,data,options={}){const r=await fetch(path,{method:'POST',headers:{'Content-Type':'application/json','X-Traps-Course':'1'},body:JSON.stringify(data),...(options?.signal?{signal:options.signal}:{})});const out=await r.json();if(!r.ok)throw Error(out.error||'Action impossible');return out;}
$('course-label').addEventListener('click',async()=>{const current=courseCatalog.find(c=>c.active);if(!current)return;const dialog=el('dialog');dialog.append(el('h2','Renommer la course active'));const label=el('label','Libellé affiché et imprimé sur les fiches'),input=el('input');input.maxLength=120;input.placeholder='Ex. Manche 1 · Demi-finale';input.value=current.label||'';label.append(input);dialog.append(label);const error=el('p'),actions=el('div',undefined,'reset-actions'),cancel=el('button','Annuler'),save=el('button','Enregistrer');actions.append(cancel,save);dialog.append(error,actions);cancel.onclick=()=>dialog.close();save.onclick=async()=>{try{save.disabled=true;await courseCommand('/api/course/label',{race:current.id,label:input.value});version='';await refreshCourses();dialog.close();}catch(e){error.textContent=e.message;}finally{save.disabled=false;}};dialog.onclose=()=>dialog.remove();document.body.append(dialog);dialog.showModal();input.focus();});
$('course-reopen').addEventListener('click',async()=>{const archived=courseCatalog.find(c=>c.key===viewArchive),current=courseCatalog.find(c=>c.active);if(!archived||!current)return;const dialog=el('dialog');dialog.append(el('h2','Reprendre cette ancienne course ?'));dialog.append(el('p','La course active sera d’abord sauvegardée dans les archives. « '+(archived.label||'Sans libellé')+' » redeviendra la course active et pourra recevoir ses fiches. Les téléphones d’une autre course ne seront pas rattachés automatiquement. Traps Manager reste indépendant.'));const agree=el('label','Je confirme la reprise de cette course','reset-confirm'),checkbox=el('input');checkbox.type='checkbox';agree.prepend(checkbox);dialog.append(agree);const error=el('p'),actions=el('div',undefined,'reset-actions'),cancel=el('button','Annuler'),go=el('button','Archiver l’actuelle et reprendre');go.disabled=true;checkbox.onchange=()=>go.disabled=!checkbox.checked;actions.append(cancel,go);dialog.append(error,actions);cancel.onclick=()=>dialog.close();go.onclick=async()=>{try{go.disabled=true;await courseCommand('/api/course/reopen',{archive:viewArchive,expectedRace:current.id,confirmation:'REPRENDRE LA COURSE'});viewArchive='';raceGeneration++;version='';events=[];await refreshCourses();render();dialog.close();}catch(e){error.textContent=e.message;go.disabled=!checkbox.checked;}};dialog.onclose=()=>dialog.remove();document.body.append(dialog);dialog.showModal();});
refreshCourses();setInterval(refreshCourses,15000);

$('manage-archives').onclick=async()=>{
 await refreshCourses();const active=courseCatalog.find(c=>c.active),choices=[...new Map(courseCatalog.filter(c=>!c.active&&c.id!==active?.id).map(c=>[c.id,c])).values()];const d=el('dialog',undefined,'archive-delete-dialog');d.append(el('h2','Effacer des courses archivées des PC'));
 d.append(el('p','La course active est protégée. L’effacement définitif concerne les archives du Serveur Jugement et leurs copies JA : fiches, notes, audios, chronos et journal. Les téléphones ne sont pas effacés.'));
 const viewedRace=courseCatalog.find(c=>c.key===viewArchive)?.id,selected=new Set(),rows=new Map(),allLabel=el('label',undefined,'archive-check-row'),all=el('input');all.type='checkbox';all.setAttribute('aria-label','Cocher toutes les archives');allLabel.append(all,el('span','Toutes les archives'));d.append(allLabel);const list=el('div',undefined,'archive-check-list');d.append(list);
 const notice=el('p','Toutes les copies archivées du même identifiant de course sont regroupées et seront effacées ensemble.'),agree=el('label','Je confirme l’effacement définitif des courses sélectionnées sur les PC','reset-confirm'),check=el('input');check.type='checkbox';agree.prepend(check);const typedLabel=el('label','Écrire EFFACER pour confirmer'),typed=el('input');typed.type='text';typed.autocomplete='off';typedLabel.append(typed);const error=el('p'),actions=el('div',undefined,'reset-actions'),cancel=el('button','Annuler'),go=el('button','Effacer la sélection','danger');go.disabled=true;actions.append(cancel,go);d.append(notice,agree,typedLabel,error,actions);let busy=false;
 const ready=()=>{go.disabled=busy||!selected.size||!check.checked||typed.value!=='EFFACER';go.textContent='Effacer la sélection'+(selected.size?' ('+selected.size+')':'');all.checked=choices.length>0&&selected.size===choices.length;all.indeterminate=selected.size>0&&selected.size<choices.length;};const changed=()=>{check.checked=false;typed.value='';ready();};
 for(const c of choices){const label=el('label',undefined,'archive-check-row'),box=el('input');box.type='checkbox';box.setAttribute('aria-label','Sélectionner '+(c.label||'Sans libellé')+' · '+c.id.slice(0,8));label.append(box,el('span',(c.label||'Sans libellé')+' · '+new Date(c.startedAt||c.archivedAt).toLocaleString('fr-FR')+' · '+c.id.slice(0,8)));list.append(label);rows.set(c.id,box);box.onchange=()=>{box.checked?selected.add(c.id):selected.delete(c.id);changed();};}
 all.onchange=()=>{selected.clear();for(const c of choices){rows.get(c.id).checked=all.checked;if(all.checked)selected.add(c.id);}changed();};check.onchange=ready;typed.oninput=ready;cancel.onclick=()=>{if(!busy)d.close();};d.addEventListener('cancel',e=>{if(busy)e.preventDefault();});
 go.onclick=async()=>{if(busy||!selected.size||!check.checked||typed.value!=='EFFACER'||!active)return;const targets=choices.filter(c=>selected.has(c.id)),deleted=[];busy=true;ready();all.disabled=check.disabled=typed.disabled=cancel.disabled=true;for(const box of rows.values())box.disabled=true;
  try{for(const target of targets){error.textContent='Effacement '+(deleted.length+1)+' / '+targets.length+' · '+(target.label||'Sans libellé');const result=await courseCommand('/api/course/delete',{archive:target.key,race:target.id,expectedRace:active.id,confirmation:'EFFACER LES ARCHIVES PC'});deleted.push({target,result});selected.delete(target.id);rows.get(target.id).checked=false;}
   error.textContent=deleted.length+' course(s) archivée(s) effacée(s) du catalogue. '+(deleted.some(x=>x.result.pending)?'Certains fichiers restent à libérer ; leur suppression sera réessayée. ':'')+'Les copies JA seront effacées à leur prochaine synchronisation.';
  }catch(e){error.textContent=deleted.length+' course(s) traitée(s) avant interruption : '+e.message+' Rouvrez la liste pour vérifier les archives restantes.';}
  finally{await refreshCourses();if(viewArchive&&deleted.some(x=>x.target.id===viewedRace))await changeCourseView('',true);busy=false;cancel.disabled=false;cancel.textContent='Fermer';go.disabled=true;}
 };
 d.onclose=()=>d.remove();document.body.append(d);d.showModal();if(!choices.length){all.disabled=true;error.textContent='Aucune course archivée effaçable.';}
};
