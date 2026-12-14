/* Pure visual ordering: packet identities and departure lists remain unchanged. */
(function(root){'use strict';
 function create(course={},items=[]){
  const start=course.sheetOrder==='start'&&Array.isArray(course.sheetBibs)&&course.sheetBibs.length>0;
  const roster=start?[...new Set(course.sheetBibs.filter(n=>Number.isInteger(n)&&n>0))]:[];
  const known=new Set(roster),extra=[...new Set(items.map(i=>i.event.bib).filter(n=>!known.has(n)))].sort((a,b)=>a-b);
  // Unexpected received bibs get separate pages; they never shift the programmed list.
  const unknownBase=Math.ceil(roster.length/10)*10;const ranks=new Map(roster.map((b,i)=>[b,i]));extra.forEach((b,i)=>ranks.set(b,unknownBase+i));
  const rank=b=>ranks.get(b)??Number.MAX_SAFE_INTEGER;
  const compare=(a,b)=>start?rank(a)-rank(b)||a-b:a-b;
  const page=b=>start?Math.floor(rank(b)/10)*10+1:Math.floor((b-1)/10)*10+1;
  const columns=first=>start?(first<=roster.length?roster.slice(first-1,first+9):extra.slice(first-1-unknownBase,first+9-unknownBase)):Array.from({length:10},(_,i)=>first+i);
  const pages=values=>[...new Set(values.map(i=>page(i.event.bib)))].sort((a,b)=>a-b);
  const label=first=>start?'Départs '+first+' à '+(first+columns(first).length-1):'Dossards '+first+' à '+(first+9);
  return {start,page,columns,pages,label,compare};
 }
 const key='judgment.sheetOrder';
 function readPreference(storage,preferenceKey=key){try{return storage.getItem(preferenceKey)==='numeric'?'numeric':'start';}catch(e){return 'start';}}
 function savePreference(storage,value,preferenceKey=key){const mode=value==='start'?'start':'numeric';try{storage.setItem(preferenceKey,mode);}catch(e){}return mode;}
 const api={create,readPreference,savePreference};if(typeof module==='object'&&module.exports)module.exports=api;else root.SheetOrder=api;
})(globalThis);

/* Visual follow state only. No network, capture, ACK or outgoing selection. */
(function(root){
 function create(){let race='',stamp='';return {enabled:true,target:null,feed(rows,current,compare=(a,b)=>a-b){if(race!==current){race=current;stamp='';this.target=null;}const next=rows.reduce((best,row)=>!best||compare(row.bib,best.bib)>0?row:best,null);if(!next)return null;this.target=next.bib;const key=String(next.bib);if(key===stamp)return null;stamp=key;return this.enabled?next.bib:null;}};}
 function scroll(container,row){
  if(!row||row.isConnected===false)return;
  const c=container.getBoundingClientRect(),r=row.getBoundingClientRect(),head=(container.querySelector('thead')||container.querySelector('tr'))?.getBoundingClientRect().height||0;
  // The border box includes native scrollbars. Follow within the actual viewport,
  // keeping the table's clearance free for overlay scrollbars as well.
  const top=c.top+(container.clientTop||0),clearance=typeof getComputedStyle==='function'?parseFloat(getComputedStyle(container).scrollPaddingBottom)||0:0;
  const bottom=(Number.isFinite(container.clientHeight)?top+container.clientHeight:c.bottom)-clearance;
  if(r.bottom>bottom)container.scrollTop+=r.bottom-bottom;else if(r.top<top+head)container.scrollTop+=r.top-top-head;
 }
 const api={create,scroll};if(typeof module==='object'&&module.exports)module.exports.LiveTableFollow=api;else root.LiveTableFollow=api;
})(globalThis);
