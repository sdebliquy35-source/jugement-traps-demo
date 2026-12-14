/* Local, fictitious teaching model. No transport, server ACK or production data. */
(function(root){'use strict';
const CONFIG={slalom:{title:'Slalom · Essai',bibs:30,red:[3,4,7,10],posts:{1:[1,2,3,4,5],2:[6,7,8],3:[9,10]},doors:[1,2,3,4,5,6,7,8,9,10]},cross:{title:'Time Trial Cross · Essai',bibs:10,red:[2],doors:['S',1,'E',2]}};
const clone=x=>JSON.parse(JSON.stringify(x));
const blank=()=>({sheets:{},drafts:{},signals:{},clocks:{start:{},finish:{}},judges:{},messages:[],shownMessages:[],unlocks:{},requests:[],refusals:[],delivery:{numeric:{},sheets:{}}});
const fresh=()=>({version:1,reference:160,discipline:'',mode:'boutons',scrollSide:'left',online:true,assignment:null,courses:{slalom:blank(),cross:blank()}});
function migrate(raw){
 const s=raw?.version===1&&raw.courses?.slalom&&raw.courses?.cross?raw:fresh();
 s.mode=['fiches','boutons'].includes(s.mode)?s.mode:'boutons';s.scrollSide=s.scrollSide==='right'?'right':'left';s.online=s.online!==false;s.reference=160;
 for(const c of Object.values(s.courses)){
  for(const [k,v]of Object.entries(blank()))if(c[k]==null)c[k]=v;
  c.delivery.numeric??={};c.delivery.sheets??={};
  // Reload ends an editor, but never silently validates a draft.
  for(const job of Object.values(c.delivery.sheets))job.editing=false;
 }
 return s;
}
const key=(bib,gate)=>bib+'|'+gate;
const neutral=()=>({value:null,strokes:[],notesInk:[],text:'',reason:'',audio:null,validated:false,draft:false,judge:''});
const hasContent=g=>!!(g&&(g.strokes?.length||g.notesInk?.length||g.text?.trim()||g.reason||g.audio));
const signature=g=>JSON.stringify([g?.strokes||[],g?.notesInk||[],g?.text||'',g?.reason||'',g?.audio||null]);
function gateState(g){if(!g||g.value===null)return 'empty';if(g.draft)return 'draft';if(g.value>0&&!g.validated)return 'needed';return 'done';}
function blocked(c,bib,gate,kind){const s=c.signals[bib];if(!s)return '';if(s.type==='absent')return 'Absent';if(kind==='cross')return CONFIG.cross.doors.indexOf(gate)>=CONFIG.cross.doors.indexOf(s.before)?'Dessalé':'';return Number(gate)>=Number(s.before)?'Dessalé':'';}
function locked(c,bib,gate,now=Date.now()){const g=c.sheets[key(bib,gate)];if(!g||g.value===null||c.unlocks[key(bib,gate)])return false;const finish=c.clocks.finish[bib];return !!finish&&now-finish>=600000;}
function setValue(c,bib,gate,value,judge,now=Date.now()){
 if(![0,2,50].includes(value)&&value!==null)throw Error('Pénalité invalide');
 if(locked(c,bib,gate,now))throw Error('Pénalité protégée avec sa justification : arrivée + 10 minutes.');
 const k=key(bib,gate),old=c.sheets[k];if((old?.value??null)===value)return false;
 if(value===null)delete c.sheets[k];else c.sheets[k]={...neutral(),value,judge:old?.judge||judge,at:now};
 delete c.drafts[k];delete c.delivery.sheets[k];
 const previous=c.delivery.numeric[bib];
 c.delivery.numeric[bib]={due:previous?.pending?previous.due:now+3000,version:(previous?.version||0)+1,pending:true,refused:false};
 return true;
}
function beginEditor(c,bib,gate){
 const k=key(bib,gate);if(c.delivery.sheets[k])c.delivery.sheets[k].editing=true;
 return clone(c.drafts[k]||c.sheets[k]);
}
function draft(c,bib,gate,data){
 const k=key(bib,gate),g=c.sheets[k];if(!g)return;
 if(signature(data)===signature(g)){delete c.drafts[k];g.draft=false;}else{c.drafts[k]=clone(data);g.draft=true;}
}
function returnEditor(c,bib,gate,data,now=Date.now()){
 const k=key(bib,gate),g=c.sheets[k];if(!g)return false;
 if(locked(c,bib,gate,now)){draft(c,bib,gate,data);if(c.delivery.sheets[k])c.delivery.sheets[k].editing=false;throw Error('Justification protégée · brouillon conservé.');}
 const content=hasContent(data),oldContent=hasContent(g),changed=signature(data)!==signature(g);let job=c.delivery.sheets[k];
 if(changed)c.sheets[k]={...clone(data),value:g.value,judge:g.judge,at:g.at,draft:false,validated:content||g.value===0};
 else g.draft=false;
 delete c.drafts[k];
 if(changed&&(content||oldContent)){
  job={due:now+20000,editing:false,pending:true,version:(job?.version||0)+1,empty:!content};c.delivery.sheets[k]=job;
 }else if(job){job.editing=false;if(job.pending)job.due=now+20000;}
 return !!job?.pending;
}
function settle(c,online,now=Date.now()){
 if(!online)return false;let changed=false;
 for(const job of Object.values(c.delivery.numeric))if(job.pending&&!job.refused&&now>=job.due){job.pending=false;job.receivedAt=now;changed=true;}
 for(const [k,job]of Object.entries(c.delivery.sheets))if(job.pending&&!job.editing&&now>=job.due&&!c.delivery.numeric[k.split('|')[0]]?.pending){job.pending=false;job.receivedAt=now;changed=true;}
 for(const request of c.requests)if(request.pending){request.pending=false;changed=true;}
 return changed;
}
function refuse(c,bib,gate,reason,now=Date.now()){
 const g=c.sheets[key(bib,gate)];if(!g)return false;
 c.refusals.push({bib,gate,value:g.value,reason,at:now,read:false});
 const job=c.delivery.numeric[bib];if(job){job.pending=true;job.refused=true;}return true;
}
function cancelSignal(c,bib){delete c.signals[bib];}
const api={CONFIG,fresh,migrate,key,neutral,gateState,blocked,locked,setValue,hasContent,signature,beginEditor,draft,returnEditor,settle,refuse,cancelSignal};
if(typeof module==='object'&&module.exports)module.exports=api;else root.TrapsModel=api;
})(globalThis);
