/* A print window owns only a snapshot of the selected sheets, never the receiver. */
((root)=>{
 'use strict';
 function title(pages,fallback){
  const unique=key=>[...new Set(pages.map(p=>p.dataset[key]).filter(Boolean))].join(' - ');
  const total=unique('printTotalBib');
  const text=total&&pages.every(p=>p.dataset.printTotalBib===total)?'total dossard '+total:
   unique('printPost')?unique('printPost')+' - Fiche '+unique('printNumber')+' - '+unique('printJudge'):fallback;
  return String(text||'Fiches Jugement').replace(/[<>:"/\\|?*\x00-\x1f]/g,'-').slice(0,190);
 }
 function open(pages,fallback,host=root){
  const target=host.open('about:blank','_blank','popup,width=1200,height=900');
  if(!target)throw Error('Autorisez la fenêtre d’impression pour imprimer ces fiches.');
  const doc=target.document;
  doc.open();doc.write('<!doctype html><html lang="fr"><head><meta charset="utf-8"></head><body class="sheet-print-window"></body></html>');doc.close();
  doc.title=title(pages,fallback);
  const base=doc.createElement('base');base.href=host.location.href;doc.head.append(base);
  const resources=[];
  for(const sheet of host.document.querySelectorAll('link[rel="stylesheet"]')){
   const link=sheet.cloneNode(true);link.href=sheet.href;
   resources.push(new Promise((resolve,reject)=>{link.onload=resolve;link.onerror=()=>reject(Error('Le style d’impression n’a pas pu être chargé.'));}));
   doc.head.append(link);
  }
  const controls=doc.createElement('nav');controls.className='sheet-print-controls';controls.setAttribute('aria-label','Impression des fiches');
  const label=doc.createElement('strong');label.textContent=doc.title;
  const status=doc.createElement('span');status.textContent='Préparation des fiches…';status.setAttribute('role','status');
  const print=doc.createElement('button');print.type='button';print.textContent='Imprimer';print.disabled=true;
  const close=doc.createElement('button');close.type='button';close.textContent='Fermer cette fenêtre';close.onclick=()=>target.close();
  controls.append(label,status,print,close);doc.body.append(controls);
  const main=doc.createElement('main'),sheets=doc.createElement('section');sheets.id='sheets';main.append(sheets);
  for(const page of pages)sheets.append(page.cloneNode(true));
  for(const image of sheets.querySelectorAll('img'))resources.push(new Promise((resolve,reject)=>{
   const failed=()=>reject(Error('Une image de fiche n’a pas pu être chargée.'));
   if(image.complete){image.naturalWidth?resolve():failed();return;}
   image.addEventListener('load',resolve,{once:true});image.addEventListener('error',failed,{once:true});
  }));
  doc.body.append(main);
  const invoke=()=>{if(!target.closed){target.focus();target.print();}};
  print.onclick=invoke;
  // Keep the title on this document for Chrome/Edge's suggested PDF filename.
  // Cancelling/closing print preview never closes a window or restores a parent title.
  const ready=Promise.all(resources).then(()=>doc.fonts?.ready).then(()=>new Promise(resolve=>{
   if(target.closed){resolve();return;}
   target.focus();
   // Background popups can suspend animation frames. A bounded paint delay also
   // lets the browser receive the title before opening its native print preview.
   target.setTimeout(()=>{
    if(!target.closed){status.textContent='Fiches prêtes';print.disabled=false;invoke();}resolve();
   },100);
  })).catch(error=>{if(!target.closed)status.textContent=error.message;return false;});
  return {window:target,ready};
 }
 const api={title,open};if(typeof module!=='undefined'&&module.exports)module.exports=api;if(root)root.JudgmentPrint=api;
})(typeof window==='undefined'?null:window);
