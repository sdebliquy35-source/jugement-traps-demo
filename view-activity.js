/* Presentation only: merge navigation, never pause receipt or transport. */
'use strict';
(function(root){
 function sheetsHidden(doc){
  return !!(doc.hidden||doc.getElementById('sheets')?.hidden||doc.documentElement?.classList.contains('chrono-list-page')||doc.body?.classList.contains('penalty-grid-window'));
 }
 function create({hidden=()=>false,set=setTimeout,clear=clearTimeout,busy=()=>{}}={}){
  let timer=null,paint=null;
  function flush(){if(timer!==null)clear(timer);timer=null;if(hidden())return;const next=paint;paint=null;busy(false);if(next)next();}
  return {
   navigate(fn){paint=fn;busy(true);if(timer!==null)clear(timer);timer=set(flush,200);},
   defer(fn){if(hidden()||timer!==null){paint=fn;return true;}return false;},
   pending:()=>timer!==null,
   flush,
  };
 }
 // Reconcile presentation nodes without detaching unchanged rows. No timers,
 // transport or business state: the received snapshot remains authoritative.
 function reconcile(parent,nodes){
  const kept=new Set(nodes);
  for(const child of [...parent.childNodes])if(!kept.has(child))parent.removeChild(child);
  let cursor=parent.firstChild;
  for(const node of nodes){if(node===cursor)cursor=cursor.nextSibling;else parent.insertBefore(node,cursor);}
 }
 function visible(node){
  if(!node||node.ownerDocument.hidden)return false;
  for(let p=node;p;p=p.parentElement)if(p.hidden||p.tagName==='DETAILS'&&!p.open)return false;
  return true;
 }
 function watch(node,paint){
  const doc=node.ownerDocument,refresh=()=>{if(visible(node))paint();};
  doc.addEventListener('visibilitychange',refresh);
  const details=[];for(let p=node.parentElement;p;p=p.parentElement)if(p.tagName==='DETAILS'){p.addEventListener('toggle',refresh);details.push(p);}
  return ()=>{doc.removeEventListener('visibilitychange',refresh);for(const p of details)p.removeEventListener('toggle',refresh);};
 }
 if(typeof module!=='undefined'&&module.exports)module.exports={create,sheetsHidden,reconcile,visible};
 if(root.document){
  root.DisplayPaint={reconcile,visible,watch};
  root.ViewWork=create({hidden:()=>sheetsHidden(document),busy:value=>document.getElementById('sheets')?.setAttribute('aria-busy',String(value))});
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)root.ViewWork.flush();});
 }
})(typeof window==='undefined'?globalThis:window);
