'use strict';
function rangeMatches(input,n){const text=input.value.trim();if(!text){input.setCustomValidity('');return true;}const parts=text.split(/[,;\s]+/);if(parts.some(p=>!/^\d+(?:[-–]\d+)?$/.test(p))){input.setCustomValidity('Utilisez des numéros ou intervalles, par exemple 1, 4–9');return false;}input.setCustomValidity('');return parts.some(p=>{const [a,b]=p.split(/[-–]/).map(Number);return n>=a&&n<=(b??a);});}
function signalLabel(bib,gate){const state=controlData.states?.find(s=>s.bib===bib);return state?.absent?'ABSENT':state?.beforeGate!=null&&(gate===undefined||gate>=state.beforeGate)?'DESSALAGE AVANT PORTE '+state.beforeGate:'';}
let liveFeedKey='',liveReceiptKey='',liveRowsSources=null,liveRows=[];
// Reuse the points already present in the view. A later justification must not
// replace their reception time or create another penalty reception.
function livePenaltyRows(points,results,arrivals){
 const rows=new Map(),primary=new Map(),group=p=>JSON.stringify([p.kind,p.device,p.bib,p.gate,p.zoneKey]);
 const row=(p,kind,value,time,gate,zone,label)=>({kind,device:p.device,bib:p.bib,gate,zone:label||zone,zoneKey:zone||'gate:'+gate,penalty:value,time:Number(time)||0,identification:p.identification,judge:p.judge,numeric:kind==='cross',origin:p.judgeKey||JSON.stringify((p.identification?.officials||[]).filter(j=>!j.gates||j.gates.includes(gate)).map(j=>[j.name,j.function]).sort())});
 const add=(p,fallback=false)=>{
  if(!['slalom','cross'].includes(p.kind)||p.penalty==null||p.gate==null)return;
  const g=group(p),k=g+'|'+p.origin,known=primary.get(g),old=rows.get(k);
  if(fallback&&known){for(const id of known){const v=rows.get(id);if(v.kind==='cross'&&v.zone===v.zoneKey&&p.zone!==p.zoneKey)v.zone=p.zone;}return;}
  if(!old||p.time>old.time)rows.set(k,p);
  if(!fallback){if(!known)primary.set(g,[k]);else if(!known.includes(k))known.push(k);}
 };
 for(const p of points||[]){const kind=p.kind||'slalom';add(row(p,kind,p.value??p.penalty,p.receivedAt,p.gate,p.zone,p.label));}
 // Older Cross captures can exist without individual points. Chronos are not
 // penalty receptions and never enter this panel.
 for(const r of results||[])if(r.kind==='cross')for(const g of r.entries||[])add(row(r,'cross',g.value,g.receivedAt??r.receivedAt,g.gate,g.zone,g.label),true);
 // Preserve historical captures that predate numeric points, but let a numeric
 // reception win even when its justification was received more recently.
 for(const a of arrivals||[])add(row(a,'slalom',a.penalty,a.receivedAt,a.gate,a.zone),true);
 return [...rows.values()].sort((a,b)=>b.time-a.time).slice(0,8);
}
function renderLive(){
 if(document.hidden||document.documentElement.classList.contains('penalty-table-page')||document.documentElement.classList.contains('chrono-list-page'))return;
 const feed=$('live-items');
 const points=typeof livePenalties==='undefined'?null:livePenalties,results=typeof numericResults==='undefined'?null:numericResults,arrivals=controlData.arrivals;
 // Conditional view responses retain these arrays: a heartbeat/receipt alone
 // must not rescan all penalty points or rebuild this small presentation.
 const sources=[shownRace.id,viewArchive,points,results,arrivals];
 if(!liveRowsSources||sources.some((value,i)=>value!==liveRowsSources[i])){liveRows=livePenaltyRows(points,results,arrivals);liveRowsSources=sources;}
 const lines=liveRows;
 const feedKey=JSON.stringify([shownRace.id,viewArchive,lines,lines.map(item=>item.numeric?numericOrigin(item):item.identification?.officials?.map(j=>j.name).join(' / ')||item.judge||postName(item.device))]);
 if(feedKey!==liveFeedKey){liveFeedKey=feedKey;feed.replaceChildren();if(viewArchive)feed.append(el('p','Consultation d’archive · ce suivi présente les réceptions conservées de cette course.'));
 if(!lines.length)feed.append(el('p','En attente des premières réceptions.'));
 const table=el('table',undefined,'information-table reception-table'),head=el('tr');for(const title of ['Reçu','Dossard','Donnée','Valeur','Juge / poste'])head.append(el('th',title));table.append(head);const body=el('tbody');table.append(body);if(lines.length)feed.append(table);
 for(const item of lines){const line=el('tr',undefined,'live-item');line.tabIndex=0;line.append(el('time',new Date(item.time).toLocaleTimeString('fr-FR')));line.append(el('strong','Doss. '+item.bib));if(item.signal){const text=item.action.startsWith('clear-')?'Signalement annulé':item.absent?'Absent':'Dessalage avant P'+item.beforeGate;line.append(el('span','Signalement'),el('b',text,item.absent?'live-absent':'live-capsize'));}else if(item.numeric&&item.kind!=='cross'){line.append(el('span',resultName(item.kind)),el('b',resultTime(item.timeValue)));}else{line.append(el('span',item.numeric?item.zone:'P'+item.gate));line.append(el('b',String(item.penalty),'live-value penalty-'+item.penalty));}const names=item.numeric?numericOrigin(item):item.identification?.officials?.map(j=>j.name).join(' / ')||item.judge||postName(item.device);line.append(el('small',names));line.onclick=()=>{if(item.numeric){if(item.kind!=='cross')$('show-chronos').click();return;}$('bib').value=item.bib;$('gate-filter').value=item.gate||'';$('device').value=item.signal?'':item.device;$('judge').value='';$('state').value='all';render();window.CoursePanels?.refreshFilters();};for(const child of [...line.children]){const cell=el('td');cell.append(child);line.append(cell);}line.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();line.click();}};body.append(line);}
 }
 const receipts=$('control-receipts');if(!DisplayPaint.visible(receipts))return;const latest=Math.max(0,...(controlData.states||[]).map(s=>s.revision));const labels=latest?Object.keys(postProfiles).map(device=>{const receipt=controlData.receipts?.find(r=>r.device===device),confirmed=receipt&&receipt.revision>=latest,online=receipt&&Date.now()-receipt.seen<45000;return postName(device)+' · '+(confirmed?'État confirmé':'Réception à confirmer')+(online?'':' · hors ligne ou APK à mettre à jour');}):[];
 const receiptKey=JSON.stringify([shownRace.id,latest,labels]);if(receiptKey===liveReceiptKey)return;liveReceiptKey=receiptKey;receipts.replaceChildren();if(!latest){receipts.textContent='Aucun signalement à diffuser.';return;}
 const list=el('ul');for(const text of labels)list.append(el('li',text));receipts.append(list);
}
DisplayPaint.watch($('control-receipts'),renderLive);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)renderLive();});
function printSelection(){for(const input of [$('bib'),$('gate-filter')]){rangeMatches(input,1);if(!input.reportValidity())return;}render();const sheets=window.PileView?PileView.makePrintSheets():$('sheets').cloneNode(true),pages=[...sheets.querySelectorAll('.sheet')];if(!pages.length){alert('Aucune fiche à imprimer pour ces filtres.');return;}const dialog=el('dialog',undefined,'print-selection');dialog.append(el('h2','Aperçu avant impression'),el('p',pages.length+' fiche(s) · '+courseTitle()+' · A4 paysage · '+(pages[0]?.classList.contains('single-comparison-sheet')?'un dossard · blocs transmetteur et déportés par poste':'dix dossards par fiche')));const summary=el('p');summary.textContent='Dossards : '+($('bib').value||'tous')+' · Portes : '+($('gate-filter').value||'toutes')+' · Juge : '+($('judge').value||'tous')+' · Fonction : '+($('function').value||'toutes')+' · Poste : '+($('device').value?postName($('device').value):'tous');dialog.append(summary);const preview=el('div',undefined,'print-preview'),nav=el('div',undefined,'print-preview-nav'),previous=el('button','Précédente'),next=el('button','Suivante'),label=el('span');let index=0;function show(){preview.replaceChildren(pages[index].cloneNode(true));label.textContent='Page '+(index+1)+' / '+pages.length;previous.disabled=index===0;next.disabled=index===pages.length-1;}previous.onclick=()=>{index--;show();};next.onclick=()=>{index++;show();};nav.append(previous,label,next);dialog.append(nav,preview);show();const actions=el('div',undefined,'reset-actions'),close=el('button','Revenir'),go=el('button','Imprimer cette sélection');close.onclick=()=>dialog.close();go.onclick=()=>{try{JudgmentPrint.open(pages,courseTitle());dialog.close();}catch(error){alert(error.message);}};actions.append(close,go);dialog.append(actions);dialog.onclose=()=>dialog.remove();document.body.append(dialog);dialog.showModal();}
$('clear-filters').onclick=()=>{for(const id of ['bib','gate-filter','device','judge','function'])$(id).value='';$('state').value='all';render();window.CoursePanels?.refreshFilters();};
