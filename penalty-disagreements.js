/* Local projection of the existing piles; optional loopback publication for video, no durable writes. */
(function(root){
 'use strict';
 const TRANSMITTER='Juge Transmetteur',DELEGATE='Juge déporté';
 const valid=(item,course)=>item&&!item.event._statusOnly&&(!item.event.race||item.event.race===course.id)&&[0,2,50].includes(item.gate.penalty);
 const cellKey=item=>JSON.stringify([item.event.run||'',item.event.bib,item.gate.gate]);
 function reference(source,item){
  const e=item.event,g=item.gate;
  const judge=(e.identification?.officials||[]).find(j=>j.function===source.role&&j.gates.includes(g.gate));
  return {sourceId:source.id,deviceId:e.device,sheetId:e.id,revision:e.revision||0,
   revisionKind:e._numericOnly?'numeric':'sheet',judge:judge?.name||source.name,
   penalty:g.penalty,justified:!!g.validated,enteredAt:g.enteredAt||e.createdAt||0};
 }
 function build(posts,course){
  if(course.discipline==='cross')return [];
  const alerts=[];
  for(const post of posts){
   const transmitter=post.sources.find(s=>s.role===TRANSMITTER);
   if(!transmitter)continue;
   const official=new Map(transmitter.items.filter(i=>valid(i,course)).map(i=>[cellKey(i),i])),differences=new Map();
   const observers=post.sources.filter(s=>s.role===DELEGATE).map(source=>({source,cells:new Map(source.items.filter(i=>valid(i,course)).map(i=>[cellKey(i),i]))}));
   for(const {source,cells}of observers){
    for(const [key,item]of cells){
     const other=official.get(key);
     if(!other||item.gate.penalty===other.gate.penalty)continue;
     if(!differences.has(key))differences.set(key,{other,delegates:[]});
     differences.get(key).delegates.push(reference(source,item));
    }
   }
   for(const [key,{other,delegates:opposed}]of differences){
    const e=other.event,gate=other.gate.gate;
    opposed.sort((a,b)=>a.judge.localeCompare(b.judge,'fr')||a.sourceId.localeCompare(b.sourceId));
    const delegates=observers.filter(({source})=>source.gates.includes(gate)).map(({source,cells})=>cells.has(key)?reference(source,cells.get(key)):
     {sourceId:source.id,deviceId:source.device,sheetId:null,revision:null,revisionKind:null,judge:source.name,penalty:null,justified:false,enteredAt:null});
    delegates.sort((a,b)=>a.judge.localeCompare(b.judge,'fr')||a.sourceId.localeCompare(b.sourceId));
    const officialReference=reference(transmitter,other);
    const comparisonId=JSON.stringify([course.id,post.id,key]);
    // Justification revisions/UUID adoption do not re-arm the same comparison.
    // A changed value, capture time or delegated source requires a new review.
    const id='disagreement:'+JSON.stringify([comparisonId,officialReference.penalty,officialReference.enteredAt,
     opposed.map(d=>[d.sourceId,d.penalty,d.enteredAt])]);
    alerts.push({id,comparisonId,courseId:course.id,
     postId:post.id,post:post.label,bib:e.bib,gate,run:e.run||'',
     transmitter:officialReference,delegates,disagreeingSources:opposed.map(d=>d.sourceId)});
   }
  }
  const ranks=new Map((course.sheetBibs||[]).map((bib,n)=>[bib,n]));
  return alerts.sort((a,b)=>(ranks.get(a.bib)??Infinity)-(ranks.get(b.bib)??Infinity)||a.bib-b.bib||a.post.localeCompare(b.post,'fr',{numeric:true})||a.gate-b.gate||a.run.localeCompare(b.run));
 }
 function pending(alerts,reviewed){const ids=new Set(reviewed);return alerts.filter(a=>!ids.has(a.id));}
 function videoSnapshot(alerts,course,archived=false,reviewed=[]){
  // Complete current state: disappearance from this set means resolved/removed.
  // Only identifiers/values are exposed; notes, drawings, audio and keys stay out.
  const checked=new Set(reviewed);
  return JSON.parse(JSON.stringify({schema:'traps.jugement-video.penalty-disagreements',version:1,
   course:{id:course.id,label:course.label||''},view:archived?'archive':'active',complete:true,
   alerts:alerts.map(a=>({...a,reviewed:checked.has(a.id)}))}));
 }
 const model={build,pending,videoSnapshot};
 if(typeof module==='object'&&module.exports){module.exports=model;return;}

 const panel=document.getElementById('penalty-disagreements');
 if(!panel)return;
 const disclosure=panel.querySelector('details'),summary=panel.querySelector('summary');
 const warning=document.getElementById('disagreement-warning'),count=document.getElementById('disagreement-count');
 const list=document.getElementById('disagreement-items');
 let alerts=[],course={},lastRace=null,lastVersion=null,signature='',limit=100,archived=false;
 let receiptRace='',receipts=[],receiptSignature='',reviewError='';
 const localReviews=new Map();
 function reviewed(){return receiptRace===course.id?[...new Set([...receipts,...(localReviews.get(course.id)||[])])]:[];}
 function paint(){
  const todo=pending(alerts,reviewed()).length;
  warning.hidden=!todo;panel.classList.toggle('has-disagreements',todo>0);
  count.textContent=todo?' · '+todo+' à vérifier':alerts.length?' · tous constatés ('+alerts.length+')':' · aucun écart';
  warning.title=todo+' non-concordance(s) à vérifier';
  if(disclosure.open)renderRows();
  root.dispatchEvent(new CustomEvent('traps:penalty-disagreements',{detail:{courseId:course.id,view:archived?'archive':'active',count:alerts.length,pending:todo}}));
 }
 function review(ids,race){
  const next=JSON.stringify([race,ids]);if(next===receiptSignature)return;
  receiptRace=race;receipts=ids;receiptSignature=next;
  for(const id of ids)localReviews.get(race)?.delete(id);
  if(race===course.id)paint();
 }
 function penalty(value){const p=document.createElement('span');p.className='live-value penalty-'+value;p.textContent=String(value);return p;}
 async function markReviewed(item){
  if(archived||item.courseId!==course.id||!alerts.some(a=>a.id===item.id))throw Error('Cet écart ne fait plus partie de la course consultée.');
  if(root.jaOffline)throw Error('La liaison avec le Serveur Jugement doit être rétablie pour constater cet écart.');
  const result=await sessionCommand('ack-alert',{race:item.courseId,id:item.id});
  if(!result.stored)throw Error('Constat non confirmé par le Serveur Jugement.');
  if(!localReviews.has(item.courseId))localReviews.set(item.courseId,new Set());
  localReviews.get(item.courseId).add(item.id);reviewError='';paint();return result;
 }
 function renderRows(){
  const top=list.scrollTop,focused=document.activeElement?.closest('[data-disagreement]')?.dataset.disagreement,checked=new Set(reviewed());
  list.replaceChildren();
  if(!alerts.length){list.append(el('p',course.discipline==='cross'?'La comparaison des juges de portes concerne le slalom.':'Aucune non-concordance entre les pénalités reçues.'));return;}
  const table=el('table',undefined,'information-table disagreement-table'),head=el('thead'),titles=el('tr');
  for(const label of ['Dossard','Porte','Poste','Transmetteur','Tous les déportés de la porte','Constat'])titles.append(el('th',label));
  head.append(titles);const body=el('tbody');table.append(head,body);list.append(table);
  for(const item of alerts.slice(0,limit)){
   const row=el('tr');row.tabIndex=0;row.setAttribute('role','button');row.dataset.disagreement=item.id;
   row.setAttribute('aria-label','Afficher la fiche du dossard '+item.bib+', porte '+item.gate+', '+item.post);
   row.append(el('td',String(item.bib)),el('td',String(item.gate)),el('td',item.post+(item.run?' · '+item.run:'')));
   const official=el('td');official.append(el('span',item.transmitter.judge+' : '),penalty(item.transmitter.penalty));row.append(official);
   const delegates=el('td');
   for(const source of item.delegates){const line=el('div',undefined,'disagreement-source');line.append(el('span',source.judge+' : '),source.penalty===null?el('span','Non reçu'):penalty(source.penalty));if(item.disagreeingSources.includes(source.sourceId))line.append(el('small',' · écart'));delegates.append(line);}row.append(delegates);
   const action=el('td');
   if(checked.has(item.id)){action.append(el('span','Vu','disagreement-reviewed'));}
   else if(archived){action.append(el('span','Archive · lecture seule'));}
   else{const button=el('button','Vu');button.type='button';button.disabled=!!root.jaOffline;button.setAttribute('aria-label','Constater l’écart du dossard '+item.bib+', porte '+item.gate);
    button.onclick=async e=>{e.stopPropagation();button.disabled=true;try{
     await markReviewed(item);
    }catch(error){reviewError=error.message;button.disabled=false;renderRows();}};
    action.append(button);
   }row.append(action);
   const show=()=>window.PileView?.revealDisagreement(item);
   row.onclick=show;row.onkeydown=e=>{if(e.target===row&&(e.key==='Enter'||e.key===' ')){e.preventDefault();show();}};body.append(row);
  }
  if(alerts.length>limit){const more=el('button','Afficher la suite · '+(alerts.length-limit)+' écart(s)');more.type='button';more.onclick=()=>{limit+=100;renderRows();};list.append(more);}
  if(reviewError){const error=el('p',reviewError,'notice');error.setAttribute('role','alert');list.append(error);}
  list.scrollTop=top;
  if(focused){const row=[...body.children].find(r=>r.dataset.disagreement===focused);if(row)row.focus({preventScroll:true});else summary.focus({preventScroll:true});}
 }
 function receive(posts,nextCourse,version,archive=false){
  if(nextCourse.id===lastRace&&version&&version===lastVersion&&!!archive===archived)return;
  const next=build(posts,nextCourse),nextSignature=JSON.stringify([nextCourse.id,nextCourse.label,nextCourse.discipline,!!archive,next]);
  lastRace=nextCourse.id;lastVersion=version;
  if(nextSignature===signature)return;
  if(course.id!==nextCourse.id||course.discipline!==nextCourse.discipline||archived!==!!archive){limit=100;list.scrollTop=0;list.replaceChildren();reviewError='';}
  course={id:nextCourse.id,label:nextCourse.label,discipline:nextCourse.discipline};alerts=next;signature=nextSignature;archived=!!archive;
  paint();
 }
 // Jugement vidéo : la page du PC récepteur publie l'état complet de la course
 // active vers GET /api/video/disagreements, à chaque changement et toutes les
 // cinq secondes pour que sa fraîcheur reste connue. Aucun constat ni pénalité.
 const publisher=['127.0.0.1','localhost','[::1]'].includes(location.hostname)&&!document.body.classList.contains('role-ja');
 let publishing=false;
 async function publish(){
  if(!publisher||document.body.classList.contains('role-ja')||publishing||archived||!course.id)return;publishing=true;
  try{await fetch('/api/video/disagreements',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(videoSnapshot(alerts,course,false,reviewed()))});}
  catch(e){}finally{publishing=false;}
 }
 if(publisher){root.addEventListener('traps:penalty-disagreements',publish);setInterval(publish,5000);}
 disclosure.addEventListener('toggle',()=>{if(disclosure.open)renderRows();});
 function selectCourse(nextCourse,archive=false){
  if(!nextCourse?.id||course.id===nextCourse.id&&course.discipline===nextCourse.discipline&&archived===!!archive)return;
  receive([],nextCourse,null,archive);
 }
 root.PenaltyDisagreements={receive,selectCourse,review,markReviewed,current:()=>({courseId:course.id,alerts,reviewed:reviewed(),archived}),videoSnapshot:()=>videoSnapshot(alerts,course,archived,reviewed())};
})(globalThis);
