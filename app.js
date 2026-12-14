/* Reference pictures are derived from the note's explicit 50 C/D line.
   No extra attachment, network transfer or change to stored handwriting. */
function fiftyNoteInfo(text){const lines=text.split('\n');for(const line of lines){if(line==='50 C — Mauvais sens, même d’une partie de tête.')return {kind:2,heading:line,rest:lines.filter(x=>x!==line).join('\n')};if(line==='50 D — Tête sous l’eau.'||line==='50 D')return {kind:3,heading:line,rest:lines.filter(x=>x!==line).join('\n')};}return null;}
function fiftyGraphic(kind,gate){const ns='http://www.w3.org/2000/svg';function node(name,attrs={},text){const e=document.createElementNS(ns,name);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,v);if(text!==undefined)e.textContent=text;return e;}
 const g=node('g',{role:'img','data-fifty-diagram':kind===2?'C':'D','aria-label':kind===2?'Schéma 50 C : 2 barré':'Schéma 50 D : tête sous l’eau'});g.append(node('rect',{width:120,height:110,fill:'white'}));
 function path(d,stroke,width=2){g.append(node('path',{d,fill:'none',stroke,'stroke-width':width,'stroke-linecap':'round','stroke-linejoin':'round'}));}
 if(kind===2){g.append(node('rect',{x:23,y:18,width:76,height:76,fill:'#ffeb00',stroke:'black','stroke-width':2}));g.append(node('text',{x:45,y:77,fill:'black','font-size':54,'font-family':'Arial','font-weight':'bold'},'2'));path('M20 96 L100 17','red',8);}
 else{path('M4 4H116V106H4Z','#b4bec6',1);path('M32 60V13H88V60','#8bb793',3);path('M32 13H88','#b4bec6',1);g.append(node('rect',{x:55,y:15,width:10,height:10,fill:'yellow',stroke:'#b4bec6','stroke-width':1}));g.append(node('text',{x:56,y:23,fill:'black','font-family':'Arial','font-size':8},gate||''));for(let y=61;y<98;y+=13){path(`M32 ${y}v7`,'#eb7b84',3);path(`M88 ${y}v7`,'#eb7b84',3);}g.append(node('path',{d:'M47 62A13 14 0 0 1 73 62V65H47Z',fill:'black'}));g.append(node('circle',{cx:60,cy:85,r:5,fill:'black'}));path('M60 66V79','black',1.5);path('M15 72L27 69L41 71L60 73L82 71L102 72','#6890be',2);path('M17 97L30 93L43 95L56 99L69 95L83 94L98 99','black',1.3);}
 return g;
}
function appendFiftyNote(svg,text,strokes,gate){const info=fiftyNoteInfo(text),ns='http://www.w3.org/2000/svg';if(!info)return;for(const line of [...svg.querySelectorAll('line')])line.remove();const layer=document.createElementNS(ns,'g');layer.setAttribute('data-fifty-notes','1');
 const measure=document.createElement('canvas').getContext('2d');
 function words(text,size,width){measure.font=`${size}px Arial`;const lines=[];for(const paragraph of text.split('\n')){let line='';for(const word of paragraph.split(/\s+/)){if(!word)continue;const trial=line?line+' '+word:word;if(measure.measureText(trial).width<=width){line=trial;continue;}if(line){lines.push(line);line='';}for(const ch of word){if(measure.measureText(line+ch).width>width&&line){lines.push(line);line='';}line+=ch;}}lines.push(line);}return lines;}
 function draw(text,x,y,width,height){if(!text)return y;let size=42,lines=words(text,size,width);while(size>1&&lines.length*size*1.15>height){size--;lines=words(text,size,width);}for(let i=0;i<lines.length;i++){const e=document.createElementNS(ns,'text');for(const [key,value] of Object.entries({x,y:y+size+i*size*1.15,fill:'#102c40','font-size':size,'font-family':'Arial, sans-serif'}))e.setAttribute(key,value);e.textContent=lines[i];layer.append(e);}return y+lines.length*size*1.15+12;}
 draw(info.heading,6,6,492,190);const picture=fiftyGraphic(info.kind,gate);picture.setAttribute('transform','translate(518.4 6) scale(1.56)');layer.append(picture);const bottom=draw(info.rest,6,212,708,670);let extent=Math.max(196,bottom+8);for(const stroke of strokes)for(const point of stroke)extent=Math.max(extent,point[1]*900+18);svg.setAttribute('viewBox',`0 0 720 ${Math.min(918,extent)}`);svg.insertBefore(layer,svg.firstChild);
}

'use strict';
const $=id=>document.getElementById(id);let shownRace={},postProfiles={},controlData={states:[],receipts:[],history:[],arrivals:[]},viewArchive='',events=[],livePenalties=[],version='',filterKey='',raceGeneration=0,printing=false,viewBeforePrint=null;
function el(tag,text,cls){const e=document.createElement(tag);if(text!==undefined)e.textContent=text;if(cls)e.className=cls;return e;}
function courseKey(e){return e.race||e.session;}
function postName(device){if(window.PileView&&(device.startsWith('poste:')||device.startsWith('inconnu:')))return PileView.postLabel(device);const identity=postProfiles[device]||events.find(e=>e.device===device&&e.identification)?.identification;const names=identity?.officials?.map(j=>j.name).join(' / ')||'Juge non renseigné';return (identity?.post?'Poste '+identity.post:identity?'Portes '+gateRanges(identity.officials.flatMap(j=>j.gates)):'Poste non renseigné')+' · '+(names.length>32?names.slice(0,31)+'…':names);}
function attributionPlace(event){const p=event.identification||postProfiles[event.device];if(p?.officials?.length&&p.officials.every(j=>j.function==='Juge déporté'))return 'Juge déporté · Portes '+gateRanges(p.officials.flatMap(j=>j.gates));return 'Poste '+(p?.post||'non renseigné');}
function officials(event,gate){return (event.identification?.officials||[]).filter(j=>gate===undefined||j.gates.includes(gate));}
function gateRanges(gates){const a=[...new Set(gates)].sort((a,b)=>a-b),out=[];for(let i=0;i<a.length;i++){let end=i;while(end+1<a.length&&a[end+1]===a[end]+1)end++;out.push(end>i?a[i]+'–'+a[end]:String(a[i]));i=end;}return out.join(', ');}
function identityKey(e){const p=e.identification;return p?JSON.stringify([p.post,p.officials.map(j=>[j.name,j.function,j.gates])]):'';}
function officialText(j){return j.name+' · '+j.function;}
function identityHeader(head,items){const e=items[0].event,box=el('div',undefined,'officials-header'+(officials(e).length>3?' many-judges':''));box.append(el('strong',attributionPlace(e)));for(const j of officials(e)){const line=el('p');line.append(el('strong',j.name),el('span',j.function,'official-role'));box.append(line);}if(!officials(e).length)box.append(el('p',e.judge||'Juge non renseigné'));head.append(box);const course=el('div',undefined,'sheet-course');course.append(el('small','COURSE / MANCHE'));course.append(el('strong',courseTitle()));head.append(course);}
function courseTitle(){return shownRace.label||'Course sans libellé';}
function latest(){const map=new Map(),captureItems=[];for(const event of events){if(event.bib<1)continue;for(const gate of event.gates){captureItems.push({event,gate});const key=JSON.stringify([courseKey(event),event.run,event.bib,event.device,gate.gate]);const old=map.get(key);const at=gate.enteredAt||event.createdAt,prior=old?(old.gate.enteredAt||old.event.createdAt):0;if(!old||at>prior||(at===prior&&(event.createdAt>old.event.createdAt||event.id===old.event.id&&event.revision>old.event.revision)))map.set(key,{event,gate});}}const captures=PileModel.captureIndex(captureItems);for(const p of (livePenalties||[])){if(p.kind!=='slalom')continue;const key=JSON.stringify([shownRace.id,p.run,p.bib,p.device,p.gate]);const same=captures.find(p,shownRace.id);if(same){same.official=!p.observation;map.set(JSON.stringify([courseKey(same.event),same.event.run,same.event.bib,same.event.device,same.gate.gate]),same);continue;}map.set(key,{event:{id:p.event,race:shownRace.id,session:p.session,run:p.run||'',device:p.device,bib:p.bib,createdAt:p.createdAt,revision:p.version,identification:p.identification||postProfiles[p.device],_numericOnly:true},gate:{gate:p.gate,penalty:p.value,enteredAt:p.enteredAt,validated:p.value===0,notes:'',strokes:[],noteStrokes:[]},official:!p.observation});}const known=new Set([...map.values()].map(x=>JSON.stringify([x.event.bib,x.event.device,x.gate.gate])));for(const state of controlData.states||[])for(const [device,identity] of Object.entries(postProfiles)){for(const number of [...new Set(identity.officials.flatMap(j=>j.gates))]){if(!state.absent&&(state.beforeGate==null||number<state.beforeGate))continue;const key=JSON.stringify([shownRace.id,'',state.bib,device,number]);if(known.has(JSON.stringify([state.bib,device,number])))continue;map.set(key,{event:{id:'signal-'+device+'-'+state.bib,race:shownRace.id,run:'',bib:state.bib,device,identification:identity,_statusOnly:true},gate:{gate:number}});}}return [...map.values()];}
function drawingArea(gate){const a=gate.drawingArea;if(Array.isArray(a)&&a.length===4&&a.every(Number.isFinite)&&a[0]>=-10&&a[1]>=-10&&a[2]<=11&&a[3]<=11&&a[0]<=0&&a[1]<=0&&a[2]>=1&&a[3]>=1)return a;return [0,0,1,1];}
function drawGate({gate,event},{showGateLabel=true}={}){if(event._statusOnly){const card=el('div',undefined,'signal-only');card.append(el('strong',signalLabel(event.bib)));card.append(el('small','Aucune pénalité créée par ce signalement'));return card;}const card=el('div',undefined,'gate'+(gate.validated?' justified':' pending'));const signal=signalLabel(event.bib,gate.gate);if(signal)card.append(el('div',signal,'gate-signal'));const heading=el('h3','Porte '+gate.gate);if(gate.audio&&gate.audio.length){const symbol=el('span',' ♪','audio-symbol');symbol.title='Justification audio disponible';heading.append(symbol);}heading.append(el('span',gate.validated?'Validée':'À justifier','badge'+(gate.validated?' done':'')));card.append(heading);
 const p=el('div',undefined,'picture');const img=el('img');img.src='./template.svg';img.alt='Schéma du kayak et des fiches de porte';p.append(img);p.append(el('div',String(gate.penalty),'pen penalty-'+gate.penalty));if(showGateLabel)p.append(el('div','Porte '+gate.gate,'gate-on-image'));
 const ns='http://www.w3.org/2000/svg';const svg=document.createElementNS(ns,'svg');const area=drawingArea(gate),x=area[0]*242,y=area[1]*271,w=(area[2]-area[0])*242,h=(area[3]-area[1])*271;svg.setAttribute('viewBox','0 0 242 271');svg.style.overflow='hidden';img.style.visibility='hidden';const kayak=document.createElementNS(ns,'image');kayak.setAttribute('href','./template.svg');kayak.setAttribute('width','242');kayak.setAttribute('height','271');svg.append(kayak);
 for(const points of gate.strokes||[]){if(!points.length)continue;const line=document.createElementNS(ns,points.length===1?'circle':'polyline');if(points.length===1){line.setAttribute('cx',x+points[0][0]*w);line.setAttribute('cy',y+points[0][1]*h);line.setAttribute('r','1.5');line.setAttribute('fill','#d21923');}else{line.setAttribute('points',points.map(point=>(x+point[0]*w)+','+(y+point[1]*h)).join(' '));line.setAttribute('fill','none');line.setAttribute('stroke','#d21923');line.setAttribute('stroke-width','2');line.setAttribute('stroke-linecap','round');line.setAttribute('stroke-linejoin','round');}svg.append(line);}p.insertBefore(svg,p.children[1]);p.setAttribute('role','button');p.setAttribute('tabindex','0');p.setAttribute('aria-label','Agrandir le schéma du dossard '+event.bib+', porte '+gate.gate);p.addEventListener('click',()=>showDiagram(svg,event,gate));p.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();showDiagram(svg,event,gate);}});card.append(p);
 const notes=el('div',undefined,'notes');notes.append(el('strong','Notes'));if((gate.noteStrokes&&gate.noteStrokes.length)||gate.notes){const preview=noteDrawing(gate.noteStrokes||[],gate.notes||'',gate.gate);preview.classList.add('note-preview');preview.setAttribute('role','button');preview.setAttribute('tabindex','0');preview.setAttribute('aria-label','Agrandir les notes de la porte '+gate.gate);preview.addEventListener('click',()=>showNotes(gate,event,svg));preview.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();showNotes(gate,event,svg);}});notes.append(preview);const printed=notePrintDrawing(gate.noteStrokes||[],gate.notes||'',gate.gate);notes.append(printed);}else notes.append(document.createTextNode(gate.validated?(gate.notes||'—'):'Justification en cours sur le téléphone'));if(gate.audio&&gate.audio.length){const listening=el('button',gate.audioPending?'Audio en attente de récupération':'Écouter','listen-audio');listening.disabled=!!gate.audioPending;listening.title='Écouter la justification audio';listening.addEventListener('click',()=>showAudio(gate,event));notes.append(listening);}card.append(notes);card.append(el('small',attributionPlace(event)+(officials(event,gate.gate).length?' · '+officials(event,gate.gate).map(j=>j.name+' ('+j.function+')').join(', '):'')+' · révision '+event.revision+(event.managerState==='pending'?' · Manager à confirmer':'')));return card;}
function renderContent(){if(window.PileView){PileView.render(latest(),postProfiles,shownRace);return;}const visibleEvents=events.filter(e=>e.bib>=1);const list=latest();$('count').textContent=visibleEvents.length;$('posts').textContent=new Set([...visibleEvents.map(x=>x.device),...Object.keys(postProfiles)]).size;$('pending').textContent=list.filter(x=>!x.event._statusOnly&&!x.gate.validated).length;
 const selected=$('device').value,devices=[...new Set([...visibleEvents.map(x=>x.device),...Object.keys(postProfiles)])].sort();$('device').replaceChildren(el('option','Tous les postes'));$('device').firstChild.value='';for(const d of devices){let o=el('option',postName(d));o.value=d;$('device').append(o);}$('device').value=selected;
 const selectedJudge=$('judge').value,names=[...new Set([...visibleEvents.flatMap(e=>officials(e).map(j=>j.name)),...Object.values(postProfiles).flatMap(p=>p.officials.map(j=>j.name))])].sort((a,b)=>a.localeCompare(b,'fr'));$('judge').replaceChildren(el('option','Tous les juges'));$('judge').firstChild.value='';for(const name of names){const o=el('option',name);o.value=name;$('judge').append(o);}$('judge').value=names.includes(selectedJudge)?selectedJudge:'';
 const groups=new Map();for(const item of list){const {event:e,gate:g}=item;if(($('judge').value||$('function').value)&&!officials(e,g.gate).some(j=>(!$('judge').value||j.name===$('judge').value)&&(!$('function').value||j.function===$('function').value)))continue;if(!rangeMatches($('bib'),e.bib)||!rangeMatches($('gate-filter'),g.gate))continue;if(selected&&e.device!==selected)continue;if($('state').value==='penalties'&&(g.penalty===0||e._statusOnly))continue;if($('state').value==='pending'&&g.validated)continue;const key=JSON.stringify([courseKey(e),e.run,e.bib,e.device,identityKey(e)]);if(!groups.has(key))groups.set(key,[]);groups.get(key).push(item);}
 const root=$('sheets');root.replaceChildren();if(!groups.size){const div=el('div',undefined,'empty');div.append(el('h2',events.length?'Aucune fiche pour ces filtres':'Prêt à recevoir les fiches'));div.append(el('p','Récepteur : port 8765 · les fiches arrivent automatiquement'));root.append(div);return;}
 if($('view').value==='matrix'){renderMatrix(root,[...groups.values()].flat());return;}
 const ordered=[...groups.values()].sort((a,b)=>a[0].event.bib-b[0].event.bib||courseKey(a[0].event).localeCompare(courseKey(b[0].event))||a[0].event.run.localeCompare(b[0].event.run));
 for(const items of ordered){items.sort((a,b)=>a.gate.gate-b.gate.gate||a.event.device.localeCompare(b.event.device));for(let offset=0;offset<items.length;offset+=4){const chunk=items.slice(offset,offset+4),e=chunk[0].event;const sheet=el('article',undefined,'sheet');sheet.dataset.sheetKey=JSON.stringify([courseKey(e),e.run,e.bib,e.device,identityKey(e),offset]);const head=el('div',undefined,'sheet-header');const title=el('div');title.append(el('h2','Dossard '+e.bib));title.append(el('p',courseTitle()+' · '+new Set(items.map(x=>x.event.device)).size+' poste(s)'));head.append(title);const meta=el('div');meta.append(el('p','Fiche '+(Math.floor(offset/4)+1)+' / '+Math.ceil(items.length/4)));meta.append(el('p','Réception '+new Date(Math.max(...chunk.map(x=>x.event.receivedAt||0))).toLocaleTimeString('fr-FR')));head.append(meta);identityHeader(head,chunk);sheet.append(head);const grid=el('div',undefined,'grid');for(const item of chunk){const card=drawGate(item);if(items.filter(x=>x.gate.gate===item.gate.gate).length>1){card.classList.add('conflict');card.prepend(el('small','Même porte renseignée par plusieurs postes'));}grid.append(card);}sheet.append(grid);sheet.append(el('p','Schéma fourni par le juge · données originales conservées dans la base locale','source'));root.append(sheet);}}
}
function render(){if(!printing&&window.ViewWork?.defer(render))return;return window.Consultation?Consultation.preserve(renderContent):renderContent();}
let viewReadState=null,appliedViewBusinessToken=null,appliedViewWarningsToken=null,controlOnlineToken=null;
function numericTableWindow(){return window.location?['chronos','penalites'].includes(new URLSearchParams(window.location.search).get('tableau')):false;}
function viewEventsUrl(){const url=window.CourseNavigation?.eventsUrl()||('/api/events'+(viewArchive?'?archive='+encodeURIComponent(viewArchive):''));if(viewArchive&&typeof detachedChronos!=='undefined'&&detachedChronos)return url+'&presentation=numeric';return numericTableWindow()&&url==='/api/events'?url+'?presentation=numeric':url;}
function viewRequestHeaders(url,generation){
 if(url!=='/api/events'&&url!=='/api/events?presentation=numeric')return undefined;
 const state=viewReadState;
 return {'X-Traps-View-Since':state&&state.url===url&&state.generation===generation?state.token:'0'};
}
function acceptViewResponse(data,url,generation){
 if(data.unchanged){
  const state=viewReadState;
  if(!state||state.url!==url||state.generation!==generation||!state.data)throw Error('Vue locale à resynchroniser');
  const previous=state.data;
  data={...previous,viewToken:data.viewToken,viewBusinessToken:data.viewBusinessToken,viewWarningsToken:data.viewWarningsToken,
   control:{...previous.control,receipts:data.controlReceipts},supervision:{...previous.supervision,outdated:data.outdated}};
 }
 viewReadState={url,generation,token:data.viewToken||'0',data};
 return data;
}
function applySnapshot(data){
 const sameBusiness=!!data.viewBusinessToken&&data.viewBusinessToken===appliedViewBusinessToken;
 const sameWarnings=!!data.viewWarningsToken&&data.viewWarningsToken===appliedViewWarningsToken;
 if(data.race){if(shownRace.id!==data.race.id||shownRace.discipline!==data.race.discipline||viewArchive){if(typeof clearCompetForwardingIndicator==='function')clearCompetForwardingIndicator();}shownRace=data.race;window.PenaltyDisagreements?.selectCourse(data.race,!!viewArchive);$('race-status').textContent=(viewArchive?'Archive consultée · ':'Course active · ')+(data.race.label||'Sans libellé')+' · '+(data.race.startedAt?'Course démarrée le '+new Date(data.race.startedAt).toLocaleString('fr-FR'):'Course initiale');}
 if(window.CourseNavigation)CourseNavigation.refreshTitle();else if(!viewArchive)$('active-course-title').textContent=data.race?.label||'Course sans libellé';
 $('connection').textContent=document.body.classList.contains('role-ja')?(window.jaHasCopy===false?'● Aucune course copiée':'● Copie locale disponible'):'● Serveur Jugement actif';$('connection').style.background='#245745';
 if(!sameBusiness)data.version=JSON.stringify([data.livePenalties,data.results?.map(r=>[r.id,r.revision]),data.race,data.events.map(e=>[e.id,e.revision,e.receivedAt,e.identification,e.gates.map(g=>!!g.audioPending)]),data.posts,data.control?.states]);
 else data.version=version;
 const nextControl=data.control||{states:[],receipts:[],history:[],arrivals:[]};
 const onlineToken=JSON.stringify((nextControl.receipts||[]).map(r=>[r.device,Date.now()-r.seen<45000]));
 const controlChanged=JSON.stringify(nextControl)!==JSON.stringify(controlData)||onlineToken!==controlOnlineToken;controlData=nextControl;controlOnlineToken=onlineToken;
 if(data.presentation==='numeric'){
  if(!sameBusiness){
   events=data.events;livePenalties=data.livePenalties||[];postProfiles=data.posts||{};version=data.version;
   if(new URLSearchParams(window.location.search).get('tableau')==='chronos')updateSessionResults(data.results||[],data.race,{live:false});
   else window.PenaltyTables?.receive(data);
  }
  appliedViewBusinessToken=data.viewBusinessToken||null;appliedViewWarningsToken=data.viewWarningsToken||null;
  return;
 }
 if(!sameBusiness){window.PenaltyTables?.receive(data);if(typeof updateSessionResults==='function')updateSessionResults(data.results||[],data.race,{live:false});}
 if((!sameBusiness||!sameWarnings)&&typeof updateSupervision==='function')updateSupervision(data.supervision||{},data);
 if(data.version!==version||(!sameBusiness&&!!data.viewBusinessToken)){events=data.events;livePenalties=data.livePenalties||[];postProfiles=data.posts||{};version=data.version;if(!printing)render();}
 if((!sameBusiness||controlChanged)&&!printing)renderLive();
 appliedViewBusinessToken=data.viewBusinessToken||null;appliedViewWarningsToken=data.viewWarningsToken||null;
}
let viewPollTimer=null,viewPollActive=false;
async function poll(){
 clearTimeout(viewPollTimer);
 if(viewPollActive)return;
 if(document.hidden||window.ViewWork?.pending()){viewPollTimer=setTimeout(poll,document.hidden?2500:200);return;}
 viewPollActive=true;
 const generation=raceGeneration;let done=()=>{};
 try{
  const url=viewEventsUrl();done=window.CourseNavigation?.loading(url)||done;
  const r=await fetch(url,{cache:'no-store',headers:viewRequestHeaders(url,generation)});const received=await r.json();if(!r.ok)throw Error(received.error||r.status);
  if(generation!==raceGeneration||url!==viewEventsUrl())return;
  const data=acceptViewResponse(received,url,generation);Consultation.receive(data,applySnapshot,generation);window.CourseNavigation?.loaded(data);
 }catch(e){viewReadState=null;appliedViewBusinessToken=appliedViewWarningsToken=controlOnlineToken=null;console.warn('Jugement affichage',e);if(viewArchive)$('archive-status').textContent=e.message;window.PenaltyTables?.unavailable();$('connection').textContent='● Récepteur indisponible';$('connection').style.background='#7b3a29';}
 finally{viewPollActive=false;done();viewPollTimer=setTimeout(poll,2500);}
}
function navigateView(){if(window.ViewWork)window.ViewWork.navigate(render);else render();}
for(const id of ['bib','gate-filter','device','state','view','judge','function'])$(id).addEventListener('input',navigateView);$('print').addEventListener('click',()=>printSelection());window.addEventListener('DOMContentLoaded',()=>poll(),{once:true});
document.addEventListener('visibilitychange',()=>{if(!document.hidden)poll();});

function renderMatrix(root,items){
 const pages=new Map();
 for(const item of items){const e=item.event,firstBib=Math.floor((e.bib-1)/10)*10+1;const key=JSON.stringify([courseKey(e),e.run,firstBib,e.device,identityKey(e)]);if(!pages.has(key))pages.set(key,[]);pages.get(key).push(item);}
 const ordered=[...pages.values()].sort((a,b)=>a[0].event.bib-b[0].event.bib);
 for(const group of ordered){const e=group[0].event,firstBib=Math.floor((e.bib-1)/10)*10+1,lastBib=firstBib+9;const gates=[...new Set(group.map(x=>x.gate.gate))].sort((a,b)=>a-b);
  const pageCount=Math.ceil(gates.length/5),base=Math.floor(gates.length/pageCount),extra=gates.length%pageCount;let offset=0;
  for(let page=0;page<pageCount;page++){const count=base+(page<extra?1:0),rowGates=gates.slice(offset,offset+count),sheet=el('article',undefined,'sheet matrix-sheet');offset+=count;sheet.dataset.gates=String(count);sheet.dataset.sheetKey=JSON.stringify([courseKey(e),e.run,firstBib,e.device,identityKey(e),page]);
   const head=el('div',undefined,'sheet-header');const name=el('div');name.append(el('h2',$('bib').value?'Dossards '+gateRanges(Array.from({length:10},(_,i)=>firstBib+i).filter(b=>rangeMatches($('bib'),b))):'Dossards '+firstBib+' à '+lastBib));name.append(el('p','Portes '+rowGates.join(' · ')));head.append(name);identityHeader(head,group);sheet.append(head);
   const wrap=el('div',undefined,'matrix-scroll'),table=el('table',undefined,'matrix'),thead=el('thead'),hr=el('tr');hr.append(el('th','Porte','gate-label'));
   const shownBibs=Array.from({length:10},(_,i)=>firstBib+i).filter(b=>rangeMatches($('bib'),b));for(const b of shownBibs)hr.append(el('th','Doss. '+b));thead.append(hr);table.append(thead);const tbody=el('tbody');
   for(const gate of rowGates){const row=el('tr');const gateHeading=el('th',String(gate),'gate-label');gateHeading.scope='row';row.append(gateHeading);
    for(const bib of shownBibs){const td=el('td');const matches=group.filter(x=>x.event.bib===bib&&x.gate.gate===gate);
     if(!matches.length){const blank=el('div',undefined,'unreceived'),pic=el('div',undefined,'picture'),img=el('img');img.src='./template.svg';img.alt='Aucune information reçue';pic.append(img);blank.append(pic);const note=el('div',undefined,'notes');note.append(el('strong','Notes'));blank.append(note);td.append(blank);}
     for(const item of matches){const card=drawGate(item,{showGateLabel:false});card.querySelector('h3')?.remove();if(!item.event._statusOnly)card.append(el('span',item.gate.validated?'Validée':'À justifier','badge'+(item.gate.validated?' done':'')));if(matches.length>1)card.classList.add('conflict');td.append(card);}
     row.append(td);
    }tbody.append(row);
   }
   table.append(tbody);wrap.append(table);sheet.append(wrap);sheet.append(el('p','Fiche numérique : A4 paysage : 10 athlètes par fiche, jusqu’à 5 portes par page. Les postes signalant une même porte restent distincts.','source'));root.append(sheet);
  }
 }
}

function noteDrawing(strokes,text='',gate=0){const ns='http://www.w3.org/2000/svg';const svg=document.createElementNS(ns,'svg');svg.setAttribute('viewBox','0 0 720 900');svg.setAttribute('aria-label','Notes manuscrites du juge');
 for(let y=75;y<900;y+=75){const line=document.createElementNS(ns,'line');for(const [k,v] of Object.entries({x1:0,x2:720,y1:y,y2:y,stroke:'#d3dfe9','stroke-width':1}))line.setAttribute(k,v);svg.append(line);}
 for(const points of strokes){if(!points.length)continue;const line=document.createElementNS(ns,points.length===1?'circle':'polyline');if(points.length===1){line.setAttribute('cx',points[0][0]*720);line.setAttribute('cy',points[0][1]*900);line.setAttribute('r',2);line.setAttribute('fill','#d21923');}else{line.setAttribute('points',points.map(x=>(x[0]*720)+','+(x[1]*900)).join(' '));line.setAttribute('fill','none');line.setAttribute('stroke','#d21923');line.setAttribute('stroke-width','4.32');line.setAttribute('stroke-linecap','round');line.setAttribute('stroke-linejoin','round');}svg.append(line);}if(text){if(typeof fiftyNoteInfo==='function'&&fiftyNoteInfo(text))appendFiftyNote(svg,text,strokes,gate);else appendNoteText(svg,text,strokes);}return svg;}
function appendNoteText(svg,text,strokes){
 const ns='http://www.w3.org/2000/svg',withInk=strokes.some(s=>s.length),left=withInk?280:20,width=700-left,height=320;
 for(const line of [...svg.querySelectorAll('line')])line.remove();
 svg.setAttribute('viewBox','0 0 720 360');
 if(withInk){let minX=720,minY=900,maxX=0,maxY=0;for(const stroke of strokes)for(const p of stroke){minX=Math.min(minX,p[0]*720);maxX=Math.max(maxX,p[0]*720);minY=Math.min(minY,p[1]*900);maxY=Math.max(maxY,p[1]*900);}const scale=Math.min(240/Math.max(24,maxX-minX),300/Math.max(24,maxY-minY));const ink=document.createElementNS(ns,'g');while(svg.firstChild)ink.append(svg.firstChild);ink.setAttribute('transform',`translate(20 20) scale(${scale}) translate(${-minX} ${-minY})`);svg.append(ink);}else svg.replaceChildren();
 const measure=document.createElement('canvas').getContext('2d');
 function wrap(size){measure.font=`${size}px Arial`;const lines=[];for(const paragraph of text.split('\n')){let line='';for(const word of paragraph.split(/\s+/)){if(!word)continue;const candidate=line?line+' '+word:word;if(measure.measureText(candidate).width<=width){line=candidate;continue;}if(line){lines.push(line);line='';}for(const character of word){if(measure.measureText(line+character).width>width&&line){lines.push(line);line='';}line+=character;}}lines.push(line);}return lines;}

 let size=60,lines=wrap(size);while(size>1&&lines.length*size*1.2>height){size-=1;lines=wrap(size);}
 const group=document.createElementNS(ns,'g');group.setAttribute('fill','#102c40');group.setAttribute('font-family','Arial, sans-serif');group.setAttribute('font-size',String(size));
 lines.forEach((line,i)=>{const node=document.createElementNS(ns,'text');node.setAttribute('x',String(left));node.setAttribute('y',String(20+size+i*size*1.2));node.textContent=line;group.append(node);});svg.append(group);
}
function showAudio(gate,event){
 const dialog=el('dialog'),title=el('h2','♪ Audio · dossard '+event.bib+' · porte '+gate.gate);dialog.append(title);
 for(const clip of gate.audio||[]){const audio=el('audio');audio.controls=true;audio.preload='none';audio.src='./audio/exemple.wav';dialog.append(audio);}
 const close=el('button','Fermer');close.addEventListener('click',()=>dialog.close());dialog.addEventListener('close',()=>{for(const audio of dialog.querySelectorAll('audio'))audio.pause();dialog.remove();});dialog.append(close);document.body.append(dialog);Consultation.watch(dialog,{event,gate,refresh:item=>{if(!item)return;dialog.close();showAudio(item.gate,item.event);}});dialog.showModal();
}
function showDiagram(original,event,gate){showJustification(gate,event,original);}
function showNotes(gate,event,original){showJustification(gate,event,original);}
function showJustification(gate,event,original){
 const dialog=el('dialog',undefined,'justification-dialog'),header=el('div',undefined,'justification-header'),heading=el('div'),title=el('h2','Dossard '+event.bib+' · Porte '+gate.gate);title.id='zoom-'+event.id+'-'+gate.gate;dialog.setAttribute('aria-labelledby',title.id);heading.append(title);heading.append(el('p','Réception de la fiche : '+((event.gateReceivedAt?.[gate.gate]||event.receivedAt)?new Date(event.gateReceivedAt?.[gate.gate]||event.receivedAt).toLocaleString('fr-FR',{day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit',second:'2-digit'}):'heure non disponible'),'reception-time'));heading.append(el('p',attributionPlace(event)+(officials(event,gate.gate).length?' · '+officials(event,gate.gate).map(j=>j.name).join(', '):'')));header.append(heading);
 const controls=el('div',undefined,'justification-actions'),close=el('button','Fermer','zoom-close');close.addEventListener('click',()=>dialog.close());
 const body=el('div',undefined,'justification-body'),diagram=el('section',undefined,'justification-panel diagram-panel'),notes=el('section',undefined,'justification-panel zoom-note-panel');diagram.append(el('h3','Schéma'));notes.append(el('h3','Notes'));
 const enlarged=original.cloneNode(true),area=drawingArea(gate),ns='http://www.w3.org/2000/svg';enlarged.setAttribute('viewBox',`${area[0]*242} ${area[1]*271} ${(area[2]-area[0])*242} ${(area[3]-area[1])*271}`);enlarged.classList.add('diagram-full');enlarged.setAttribute('role','img');enlarged.setAttribute('aria-label','Schéma et annotations du juge, porte '+gate.gate);
 const penalty=document.createElementNS(ns,'g');penalty.setAttribute('class','zoom-penalty');penalty.setAttribute('aria-label','Pénalité '+gate.penalty);const rect=document.createElementNS(ns,'rect');for(const [key,value] of Object.entries({x:23,y:211,width:53,height:48,fill:gate.penalty===50?'#c62828':gate.penalty===2?'#ffde3b':'#00ff00'}))rect.setAttribute(key,value);penalty.append(rect);const number=document.createElementNS(ns,'text');for(const [key,value] of Object.entries({x:49.5,y:235,'dominant-baseline':'central','text-anchor':'middle','font-family':'Arial, sans-serif','font-size':34,'font-weight':800,fill:gate.penalty===50?'#fff':'#000'}))number.setAttribute(key,value);number.textContent=gate.penalty;penalty.append(number);enlarged.insertBefore(penalty,enlarged.querySelector('polyline,circle'));diagram.append(enlarged);
 if((gate.noteStrokes||[]).some(s=>s.length)||gate.notes){const note=noteDrawing(gate.noteStrokes||[],gate.notes||'',gate.gate);note.classList.add('note-full');notes.append(note);}else notes.append(el('p','Aucune note associée.','zoom-empty'));
 if((gate.audio||[]).length){const listen=el('button',gate.audioPending?'Audio en attente':'Écouter','zoom-audio'),players=el('div',undefined,'zoom-audio-players');listen.disabled=!!gate.audioPending;listen.setAttribute('aria-expanded','false');players.hidden=true;for(const clip of gate.audio){const audio=el('audio');audio.controls=true;audio.preload='none';audio.src='./audio/exemple.wav';players.append(audio);}listen.addEventListener('click',()=>{players.hidden=!players.hidden;listen.setAttribute('aria-expanded',String(!players.hidden));if(players.hidden){for(const audio of players.querySelectorAll('audio'))audio.pause();}else{const first=players.querySelector('audio');if(first)first.play().catch(()=>{});}});controls.append(listen);notes.append(players);}
 controls.append(close);header.append(controls);body.append(diagram,notes);dialog.append(header,body);
 let startedOutside=false;const outside=e=>{const r=dialog.getBoundingClientRect();return e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom;};dialog.addEventListener('pointerdown',e=>{startedOutside=e.target===dialog&&outside(e);});dialog.addEventListener('click',e=>{if(startedOutside&&e.target===dialog&&outside(e))dialog.close();startedOutside=false;});dialog.addEventListener('close',()=>{for(const audio of dialog.querySelectorAll('audio'))audio.pause();dialog.remove();});document.body.append(dialog);Consultation.watch(dialog,{event,gate,refresh:item=>{if(!item)return;const svg=drawGate(item).querySelector('svg');dialog.close();showJustification(item.gate,item.event,svg);}});dialog.showModal();
}

// Crop only the printable handwriting to its ink bounds; keep every stroke.
function notePrintDrawing(strokes,text='',gate=0){const svg=noteDrawing(strokes,text,gate);svg.classList.add('note-print');if(text)return svg;for(const line of svg.querySelectorAll('line'))line.remove();let minX=720,minY=900,maxX=0,maxY=0;for(const stroke of strokes)for(const p of stroke){minX=Math.min(minX,p[0]*720);maxX=Math.max(maxX,p[0]*720);minY=Math.min(minY,p[1]*900);maxY=Math.max(maxY,p[1]*900);}const pad=16;if(minX<=maxX)svg.setAttribute('viewBox',`${minX-pad} ${minY-pad} ${Math.max(32,maxX-minX+2*pad)} ${Math.max(32,maxY-minY+2*pad)}`);return svg;}
let titleBeforePrint=null;
function preparePrintTitle(pages){if(titleBeforePrint===null)titleBeforePrint=document.title;document.title=JudgmentPrint.title(pages,courseTitle());}
window.addEventListener('beforeprint',()=>{if(viewBeforePrint===null)viewBeforePrint=$('view').value;printing=true;render();preparePrintTitle([...document.querySelectorAll('#sheets .sheet')]);});
window.addEventListener('afterprint',()=>{if(titleBeforePrint!==null){document.title=titleBeforePrint;titleBeforePrint=null;}printing=false;if(viewBeforePrint!==null){$('view').value=viewBeforePrint;viewBeforePrint=null;}render();});

// The reset action is available only from the receiver PC, never from a phone.
let resetRaceId=null;
$('new-race').addEventListener('click',async()=>{
 if(viewArchive){alert('Revenez à la course active avant de démarrer une nouvelle course.');return;}
 try{
  const response=await fetch('/api/race',{cache:'no-store'});if(!response.ok)throw Error('Récepteur à mettre à jour ou indisponible');
  const race=await response.json();
  if(!race.canReset){alert('Pour démarrer une nouvelle course, ouvrez http://127.0.0.1:8765 directement sur le PC récepteur.');return;}
  resetRaceId=race.id;$('reset-confirm').checked=false;$('confirm-race').disabled=true;$('reset-error').textContent='';$('new-race-dialog').showModal();
 }catch(e){alert(e.message);}
});
$('reset-confirm').addEventListener('change',()=>{$('confirm-race').disabled=!$('reset-confirm').checked;});
$('cancel-race').addEventListener('click',()=>$('new-race-dialog').close());
$('confirm-race').addEventListener('click',async()=>{
 if(!$('reset-confirm').checked||!resetRaceId)return;
 $('confirm-race').disabled=true;$('cancel-race').disabled=true;
 try{
  const response=await fetch('/api/race/reset',{method:'POST',headers:{'Content-Type':'application/json','X-TRAPS-Reset':'1'},body:JSON.stringify({raceId:resetRaceId,confirmation:'NOUVELLE COURSE'})});
  const data=await response.json();if(!response.ok)throw Error(data.error||'Réinitialisation impossible');
  raceGeneration++;events=[];version='';if(typeof refreshCourses==='function')refreshCourses();$('bib').value='';$('device').value='';$('state').value='all';render();$('new-race-dialog').close();
  $('race-status').textContent='Nouvelle course prête · archive : data/archives/'+data.archive;
 }catch(e){$('reset-error').textContent=e.message;}
 finally{$('confirm-race').disabled=!$('reset-confirm').checked;$('cancel-race').disabled=false;}
});
