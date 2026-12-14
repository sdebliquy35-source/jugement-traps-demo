/* Pure projection: original events and revisions are never rewritten or duplicated. */
(function(root){
 'use strict';
 const TRANSMITTER='Juge Transmetteur',DELEGATE='Juge déporté';
 const numbers=a=>[...new Set((a||[]).filter(n=>Number.isInteger(n)&&n>0))].sort((a,b)=>a-b);
 const profile=e=>e.identification||{};
 const judges=p=>(p.officials||[]).filter(j=>j&&Array.isArray(j.gates));
 const postKey=p=>'poste:'+(/^\d+$/.test(String(p).trim())?String(Number(p)):String(p).trim());
 const sourceKey=(device,j)=>JSON.stringify([device,j.name||'',j.function||'']);
 function build(items,registrations={},plan=null){
  const posts=new Map(),identities=[],knownIdentities=new Set(),sourceItems=new WeakMap();
  function addIdentity(device,p){const key=JSON.stringify([device,p]);if(!knownIdentities.has(key)){knownIdentities.add(key);identities.push({device,p});}}
  for(const [device,p]of Object.entries(registrations))addIdentity(device,p);
  for(const item of items)addIdentity(item.event.device,profile(item.event));
  function ensure(id,label){if(!posts.has(id))posts.set(id,{id,label,gates:[],sources:new Map()});return posts.get(id);}
  for(const configured of plan?.posts||[]){const p=ensure(postKey(configured.number),'Poste '+configured.number);p.gates=numbers(configured.gates);}
  // Current transmitter assignments define each post; archives fall back to their saved identities.
  const current=new Map();for(const [device,p]of Object.entries(registrations))for(const j of judges(p))if(j.function===TRANSMITTER&&String(p.post||'').trim()){const key=postKey(p.post);current.set(key,numbers([...(current.get(key)||[]),...j.gates]));}
  for(const {device,p}of identities)for(const j of judges(p))if(j.function===TRANSMITTER&&String(p.post||'').trim()){const post=ensure(postKey(p.post),'Poste '+p.post);post.gates=numbers([...post.gates,...(current.get(post.id)||[]),...j.gates]);}
  // Legacy unidentified sheets remain discoverable, without inventing a named post.
  for(const {event:e,gate:g}of items)if(!judges(profile(e)).length){const post=ensure('inconnu:'+e.device,'Poste non renseigné · '+e.device.slice(0,6));post.gates=numbers([...post.gates,g.gate]);}
  function attach(post,device,j,item){const key=j.function===TRANSMITTER?'transmetteur:'+post.id:sourceKey(device,j);if(!post.sources.has(key))post.sources.set(key,{id:key,device,devices:[],names:[],name:'',role:j.function||'Non renseignée',gates:[],items:[]});const s=post.sources.get(key);if(!s.devices.includes(device))s.devices.push(device);if(!s.names.includes(j.name||'Juge non renseigné'))s.names.push(j.name||'Juge non renseigné');s.name=s.names.join(' / ');s.gates=numbers([...s.gates,...j.gates.filter(g=>post.gates.includes(g))]);if(item){if(!sourceItems.has(s))sourceItems.set(s,new Set());const key=JSON.stringify([item.event.id,item.gate.gate]);if(!sourceItems.get(s).has(key)){sourceItems.get(s).add(key);s.items.push(item);}}}
  for(const {device,p}of identities)for(const j of judges(p))for(const post of posts.values())if(j.function===DELEGATE||post.id===postKey(p.post)){if(j.gates.some(g=>post.gates.includes(g)))attach(post,device,j);}
  for(const item of items){const {event:e,gate:g}=item,p=profile(e),officials=judges(p);if(!officials.length){const post=posts.get('inconnu:'+e.device);attach(post,e.device,{name:e.judge||'Juge non renseigné',function:'Non renseignée',gates:post.gates},item);continue;}for(const j of officials)if(j.gates.includes(g.gate))for(const post of posts.values())if(post.gates.includes(g.gate)&&(j.function===DELEGATE||post.id===postKey(p.post)))attach(post,e.device,j,item);}
  return [...posts.values()].map(p=>({...p,sources:[...p.sources.values()].map(s=>({...s,allItems:s.items,items:currentCells(s.items)})).sort((a,b)=>(a.role===DELEGATE)-(b.role===DELEGATE)||a.name.localeCompare(b.name,'fr')||a.device.localeCompare(b.device))})).sort((a,b)=>a.label.localeCompare(b.label,'fr',{numeric:true}));
 }
 function newer(a,b){if(!b)return true;if(!!a.event._statusOnly!==!!b.event._statusOnly)return !a.event._statusOnly;if(!!a.official!==!!b.official)return !!a.official;const x=a.gate.enteredAt||a.event.createdAt||0,y=b.gate.enteredAt||b.event.createdAt||0;return x>y||x===y&&((a.event.createdAt||0)>(b.event.createdAt||0)||a.event.id===b.event.id&&(a.event.revision||0)>(b.event.revision||0));}
 // Cross-session fallback is restricted to an identical capture in the same transmitter post.
 function matchesCapture(item,p,race){
  const e=item.event,g=item.gate;
  if((e.race||'legacy')!==(p.race||race||'legacy')||e.bib!==p.bib||g.gate!==p.gate||g.penalty!==p.value)return false;
  if(e.id===p.event)return e.device===p.device&&(!g.enteredAt||g.enteredAt===p.enteredAt);
  const post=profile(e),other=p.identification||{},transmitter=q=>judges(q).some(j=>j.function===TRANSMITTER&&j.gates.includes(g.gate));
  return (e.run||'')===(p.run||'')&&Number.isSafeInteger(g.enteredAt)&&g.enteredAt>0&&g.enteredAt===p.enteredAt&&String(post.post||'').trim()!==''&&String(other.post||'').trim()!==''&&postKey(post.post)===postKey(other.post)&&transmitter(post)&&transmitter(other)&&(e.createdAt||0)>=(p.createdAt||0);
 }
 function matchingCapture(items,p,race){let best=null;for(const item of items)if(matchesCapture(item,p,race)&&(!best||newer({...item,official:false},{...best,official:false})))best=item;return best;}
 // Index references only: avoid a scan of every sheet for every numeric point.
 function captureIndex(items){
  const origins=new Map(),captures=new Map(),add=(map,key,item)=>{if(!map.has(key))map.set(key,[]);map.get(key).push(item);};
  const originKey=(race,id,bib,gate,value)=>JSON.stringify([race||'legacy',id,bib,gate,value]);
  const captureKey=(e,g)=>{const p=profile(e);return Number.isSafeInteger(g.enteredAt)&&g.enteredAt>0&&String(p.post||'').trim()!==''&&judges(p).some(j=>j.function===TRANSMITTER&&j.gates.includes(g.gate))?JSON.stringify([e.race||'legacy',e.run||'',postKey(p.post),e.bib,g.gate,g.penalty,g.enteredAt]):null;};
  for(const item of items){const e=item.event,g=item.gate;add(origins,originKey(e.race,e.id,e.bib,g.gate,g.penalty),item);const key=captureKey(e,g);if(key!==null)add(captures,key,item);}
  return {find(p,race){const key=captureKey({race:p.race||race,run:p.run,bib:p.bib,identification:p.identification},{gate:p.gate,penalty:p.value,enteredAt:p.enteredAt});return matchingCapture([...(origins.get(originKey(p.race||race,p.event,p.bib,p.gate,p.value))||[]),...(key===null?[]:captures.get(key)||[])],p,race);}};
 }
 function currentCells(items){const latest=new Map();for(const item of items){const e=item.event,key=JSON.stringify([e.race||e.session,e.run||'',e.bib,item.gate.gate]);if(newer(item,latest.get(key)))latest.set(key,item);}return [...latest.values()];}
 function contributors(source,items){const cells=new Set(items.map(i=>JSON.stringify([i.event.bib,i.gate.gate])));return [...new Set((source.allItems||source.items).filter(i=>!i.event._statusOnly&&cells.has(JSON.stringify([i.event.bib,i.gate.gate]))).flatMap(i=>judges(profile(i.event)).filter(j=>j.function===source.role&&j.gates.includes(i.gate.gate)).map(j=>j.name)))];}
 function canCompare(a,b){return !!a&&!!b&&a.id!==b.id&&!(a.role===TRANSMITTER&&b.role===TRANSMITTER);}
 function firstBib(bib){return Math.floor((bib-1)/10)*10+1;}
 function pages(items){return numbers(items.map(x=>firstBib(x.event.bib)));}
 function chunks(gates){const n=Math.ceil(gates.length/5);if(!n)return[];const min=Math.floor(gates.length/n),extra=gates.length%n,out=[];let at=0;for(let i=0;i<n;i++){const size=min+(i<extra?1:0);out.push(gates.slice(at,at+size));at+=size;}return out;}
 function cell(source,bib,gate){if(!source.gates.includes(gate))return {state:'not-judged',items:[]};const matches=source.items.filter(x=>x.event.bib===bib&&x.gate.gate===gate);return {state:matches.length?'received':'not-received',items:matches};}
 function singleColumns(posts){
  const delegates=new Map(),result=[];
  for(const post of posts)for(const source of post.sources)if(source.role===DELEGATE){let col=delegates.get(source.id);if(!col){col={id:source.id,label:'Juge déporté',name:source.name,source:{...source,items:[],allItems:[],gates:[]},gates:[]};delegates.set(source.id,col);}col.gates=numbers([...col.gates,...source.gates]);col.source.gates=col.gates;col.source.items=currentCells([...col.source.items,...source.items]);col.source.allItems=currentCells([...col.source.allItems,...(source.allItems||source.items)]);}
  const ordered=[...delegates.values()].sort((a,b)=>a.gates[0]-b.gates[0]||a.name.localeCompare(b.name,'fr')||a.id.localeCompare(b.id));
  for(const post of posts){for(const source of post.sources.filter(s=>s.role!==DELEGATE))result.push({id:post.id+source.id,label:post.label,name:source.name,source,gates:post.gates});for(const col of ordered)if(post.gates.includes(col.gates[0]))result.push(col);}
  return result;
 }
 const api={singleColumns,build,matchesCapture,matchingCapture,captureIndex,currentCells,contributors,postKey,canCompare,firstBib,pages,chunks,cell,TRANSMITTER,DELEGATE};if(typeof module==='object'&&module.exports)module.exports=api;else root.PileModel=api;
})(globalThis);

/* Presentation only: group each transmitter with its comparable delegates. */
(function(root){
 'use strict';
 const DELEGATE='Juge déporté',BASE_COLUMN=100,LABEL_RATIO=.52,GAP_RATIO=1/3;
 const numbers=a=>[...new Set(a.filter(Number.isInteger))].sort((a,b)=>a-b);
 function groups(posts){
  return posts.map(post=>{
   const transmitter=post.sources.find(s=>s.role!==DELEGATE)||{id:post.id+'-missing',name:'Non reçu',role:'Juge Transmetteur',gates:post.gates,items:[]};
   const gates=numbers(post.gates.filter(g=>transmitter.gates.includes(g)));
   const delegates=post.sources.filter(s=>s.role===DELEGATE&&s.gates.some(g=>gates.includes(g))).map(s=>({...s,gates:gates.filter(g=>s.gates.includes(g))})).sort((a,b)=>a.gates[0]-b.gates[0]||a.name.localeCompare(b.name,'fr')||a.id.localeCompare(b.id));
   return {id:post.id,label:post.label,gates,columns:[{...transmitter,gates},...delegates]};
  }).filter(g=>g.gates.length);
 }
 function pages(groups,width,height=718){
  width=Math.max(1,Number(width)||1);height=Math.max(1,Number(height)||718);
  const units=g=>LABEL_RATIO+g.columns.length,out=[];let row=[],used=0;
  function flush(){if(!row.length)return;const total=used,unit=width/total,maxGates=Math.max(...row.map(g=>g.gates.length)),diagram=Math.min(112,Math.max(1,(height-108)/(maxGates*1.5)));
   out.push({groups:row,width,unit,totalUnits:total,diagram,notes:diagram/2});row=[];used=0;}
  for(const group of groups){
   // Normal posts have at most five gates. Historical wider posts get a complete
   // continuation, never a truncated column or a fabricated penalty.
   for(let n=0;n<group.gates.length;n+=5){const part={...group,gates:group.gates.slice(n,n+5),part:n/5},size=units(part);
    if(n)flush();if(row.length&&(used+GAP_RATIO+size)*BASE_COLUMN>width)flush();
    if(row.length)used+=GAP_RATIO;row.push(part);used+=size;
    if(n+5<group.gates.length)flush();
   }
  }flush();return out;
 }
 function mismatch(group,bib,gate){
  const value=s=>s.items.find(i=>i.event.bib===bib&&i.gate.gate===gate&&!i.event._statusOnly)?.gate.penalty;
  const official=value(group.columns[0]);if(![0,2,50].includes(official))return false;
  return group.columns.slice(1).some(s=>s.gates.includes(gate)&&[0,2,50].includes(value(s))&&value(s)!==official);
 }
 const api={groups,pages,mismatch,BASE_COLUMN,LABEL_RATIO,GAP_RATIO,DELEGATE};
 if(typeof module==='object'&&module.exports)module.exports.SingleBibLayout=api;else root.SingleBibLayout=api;
})(globalThis);
