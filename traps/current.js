/* APK160 presentation adapter. All delivery indicators below are local simulations. */
(function(){'use strict';
state=M.migrate(state);
const envelope='<svg viewBox="0 0 40 40" aria-hidden="true"><rect x="5" y="9" width="30" height="23" rx="3" fill="none" stroke="#c62828" stroke-width="3"/><path d="m6 11 14 12 14-12" fill="none" stroke="#c62828" stroke-width="3"/></svg>';
const thumb='<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M8 19h6l6-12c2-3 5-1 5 2l-1 8h9c3 0 3 2 2 5l-3 11H15l-2-2H8z" fill="#ffde3b" stroke="#5d6870" stroke-width="1.5"/><text x="24" y="29" text-anchor="middle" font-family="Arial,sans-serif" font-weight="bold" font-size="17" fill="#737373">?</text></svg>';
const bubble='<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M10 8h23v20H19l-7 6v-6h-2z" fill="#ffde3b" stroke="#102c40" stroke-width="2"/><path d="M22 13v7" stroke="#102c40" stroke-width="2"/><circle cx="22" cy="24" r="1.3" fill="#102c40"/></svg>';
let scrollCleanup=null,paletteCleanup=null;
const oldDispose=dispose;
dispose=function(){oldDispose();scrollCleanup?.();scrollCleanup=null;paletteCleanup?.();paletteCleanup=null;for(const name of ['onpointerdown','onpointermove','onpointerup','onpointercancel'])$('app')[name]=null;};
const activeMessage=()=>assignment()?.role==='ja'?null:course()?.messages.find(m=>m.stage!=='done');
const newRefusal=()=>state.discipline&&course().refusals.some(r=>!r.read);
titleBar=function(title,back=true){
 const m=state.discipline?activeMessage():null;
 const left=back?'<button class="back" id="nav-back" aria-label="Revenir">‹</button>':newRefusal()?'<button class="info-alert" id="info" aria-label="Nouveau refus de transmission">⚠</button>':m?'<button id="message" class="status-icon '+(m.stage==='read'?'':'pulse')+'" aria-label="'+(m.stage==='read'?'Confirmer la réalisation du message':'Lire le message en attente')+'">'+(m.stage==='read'?thumb:envelope)+'</button>':'<button class="round" id="info" aria-label="Informations">i</button>';
 return '<div class="appbar">'+left+(assignment()&&assignment().role!=='ja'?'<button class="status-icon call-icon" id="judge-call" aria-label="Appeler le Secrétariat et le Juge Arbitre">'+bubble+'</button>':'')+'<h2>'+esc(title)+'</h2><button class="menu-button" id="menu" aria-label="Menu des options">☰</button></div>';
};
bindBar=function(back){bind('nav-back',back||roles);bind('menu',menu);bind('info',info);bind('message',openMessage);bind('judge-call',judgeCall);};
messageIcon=()=>'';
const oldContext=updateContext;
const oldHome=home;
home=function(){oldHome();$('app').querySelector('.home-title').textContent='TRAPS 2.0 · APK160';$('app').querySelector('.home-logo').alt='TRAPS 2.0 · Démonstration APK160';};
updateContext=function(){
 oldContext();if(!state.discipline)return;
 const c=course(),n=Object.values(c.delivery.numeric).filter(x=>x.pending).length,s=Object.values(c.delivery.sheets).filter(x=>x.pending).length;
 $('context-content').insertAdjacentHTML('beforeend','<div class="delivery-demo"><b>Réception simulée</b><p>'+n+' lot(s) de pénalités en attente<br>'+s+' justification(s) en attente</p><button id="demo-network">'+(state.online?'Simuler une coupure Wi-Fi':'Rétablir le Wi-Fi simulé')+'</button><button id="demo-refusal">Illustrer un refus</button><p>Aucun échange réel. Ces commandes ne modifient que cet essai.</p></div>');
 bind('demo-network',()=>{state.online=!state.online;persist();updateContext();toast(state.online?'Connexion fictive rétablie.':'Coupure fictive : les saisies restent disponibles.');});bind('demo-refusal',simulateRefusal);
};
async function simulateRefusal(){
 const g=gates().find(g=>field(g));if(g==null)return toast('Saisissez d’abord une pénalité sur ce dossard.');
 M.refuse(course(),bib,g,'Correction arrivée après la protection de course · exemple fictif.');persist();refreshCurrent();toast('Refus fictif enregistré. Le triangle mène à son motif.');
}
info=async function(){
 const c=course(),refusals=c.refusals.filter(r=>!r.read),end=c.clocks.finish[bib];
 for(const r of refusals)r.read=true;persist();
 await modal('Informations du jugement','<p>Démo APK160 · aucune connexion réelle à Jugement.</p>'+refusals.map(r=>'<p class="refusal-detail"><b>Dossard '+r.bib+' · porte '+r.gate+' · pénalité '+r.value+'</b><br>'+esc(r.reason)+'</p>').join('')+'<p>Réception simulée : '+Object.values(c.delivery.numeric).filter(x=>x.pending).length+' lot(s) de pénalités et '+Object.values(c.delivery.sheets).filter(x=>x.pending).length+' justification(s) en attente.</p><p>Les pénalités attendent 3 secondes par lot de dossard ; les corrections ne repoussent pas cette échéance. Les justifications attendent séparément 20 secondes après Valider.</p><p>'+ (end?'Pénalités et justifications protégées à '+clockText(end+600000,true)+'.':'Pas d’arrivée enregistrée : pas de cadenas de fin de course.')+'</p><p>'+ (storageOK?'Sauvegarde locale disponible.':'Stockage indisponible : essai conservé en mémoire seulement.')+'</p>',[['Fermer',null]]);refreshCurrent();
};
async function judgeCall(){
 const texts=["J'ai besoin d'être un peu remplacé","J'ai un problème avec mon TRAPS","J'ai un autre problème de matériel"];
 const body='<label class="form-field">Message<select id="call-kind">'+texts.map((t,i)=>'<option value="'+i+'">'+esc(t)+'</option>').join('')+'<option value="free">Message libre</option></select></label><label class="form-field" id="call-free-label" hidden>Message libre · 1 à 49 caractères<input id="call-free" maxlength="98"></label><p>Appel fictif conservé dans ce navigateur.</p>';
 const waiting=modal('Secrétariat et Juge Arbitre',body,[['Annuler',false],['Envoyer',true,'dark']]);
 $('call-kind').onchange=()=>{$('call-free-label').hidden=$('call-kind').value!=='free';};
 const send=await waiting;if(!send)return;
 const free=$('call-kind').value==='free',text=free?$('call-free').value.trim():texts[+$('call-kind').value];
 if(!text||[...text].length>49)return toast('Le message libre doit contenir de 1 à 49 caractères.');
 course().requests.push({text,pending:true,at:Date.now()});persist();toast('Appel fictif enregistré.');
}
bibBar=function(){return '<div class="bibnav"><button id="prev" aria-label="Dossard précédent" '+(bib<=1?'disabled':'')+'>‹</button><button class="bib-choice" id="bib" aria-label="Choisir un dossard">DOSSARD '+bib+'</button><button id="next" aria-label="Dossard suivant" '+(bib>=config().bibs?'disabled':'')+'>›</button></div>';};
bindBib=function(){bind('prev',()=>changeBib(bib-1));bind('next',()=>changeBib(bib+1));bind('bib',chooseBib);bindSwipe();};
async function chooseBib(){
 const pending=modal('Choisir un dossard','<div class="bib-list" role="list">'+Array.from({length:config().bibs},(_,i)=>'<button data-bib="'+(i+1)+'" '+(i+1===bib?'aria-current="true"':'')+'>Dossard '+(i+1)+'</button>').join('')+'</div>',[['Annuler',null]]);
 $('modal-content').querySelectorAll('[data-bib]').forEach(b=>b.onclick=()=>closeModal(+b.dataset.bib));
 const list=$('modal-content').querySelector('.bib-list'),current=list.querySelector('[aria-current]');
 requestAnimationFrame(()=>{list.scrollTop=current.offsetTop-list.firstElementChild.offsetTop;});
 const choice=await pending;if(choice)changeBib(choice);
}
function bindSwipe(){
 const area=$('app').querySelector('.bibnav');if(!area)return;let origin=null,swiping=false;
 area.onpointerdown=e=>{swiping=false;if(origin||e.isPrimary===false){origin=null;return;}origin=e.pointerType==='touch'?{x:e.clientX,y:e.clientY,id:e.pointerId,at:e.timeStamp}:null;};
 area.onpointermove=e=>{if(!origin||origin.id!==e.pointerId)return;const dx=e.clientX-origin.x,dy=e.clientY-origin.y;if(e.timeStamp-origin.at>1200||Math.abs(dy)>48&&Math.abs(dy)>=Math.abs(dx)){origin=null;return;}swiping=Math.abs(dx)>=48&&Math.abs(dx)>Math.abs(dy)*1.7;};
 area.onpointerup=e=>{if(!origin||origin.id!==e.pointerId)return;const dx=e.clientX-origin.x,dy=e.clientY-origin.y;swiping=e.timeStamp-origin.at<=1200&&Math.abs(dx)>=48&&Math.abs(dx)>Math.abs(dy)*1.7;origin=null;if(swiping){e.preventDefault();e.stopPropagation();changeBib(bib+(dx<0?1:-1));}};
 area.onpointercancel=()=>{origin=null;};
 area.addEventListener('click',event=>{if(swiping){event.preventDefault();event.stopPropagation();}},true);
}
signalBanner=function(){const s=course().signals[bib];return s?'<button id="signal-banner" class="signal-banner" aria-label="Annuler le signalement pour le dossard '+bib+'">'+(s.type==='absent'?'Compétiteur absent':'Dessalage avant '+gateLabel(s.before,true))+' · toucher pour annuler</button>':'';};
const oldBindFooter=bindFooter;
bindFooter=function(){oldBindFooter();bind('signal-banner',cancelSignal);};
async function cancelSignal(){if(await confirmLocal('Annuler le signalement ?','Dossard '+bib+' · la saisie redevient disponible immédiatement, y compris pendant une coupure fictive.')){M.cancelSignal(course(),bib);persist();actionScreen();}}
const oldChrono=chronoScreen;
chronoScreen=function(){oldChrono();bind('signal-banner',cancelSignal);};
const oldPosts=showPosts;
showPosts=function(){oldPosts();for(const b of $('app').querySelectorAll('[id^="post-"]')){const click=b.onclick;b.onclick=()=>{setup.delegated=false;click();};}const disabled=$('app').querySelector('button[disabled]');if(disabled){disabled.disabled=false;disabled.textContent='Juge déporté · choisir les portes';disabled.onclick=delegateSetup;}};
function delegateSetup(){
 setup.delegated=true;setup.role='slalom';setup.post='Déporté';setup.judge=course().judges['Déporté']||'';screen='delegate-setup';
 setView('<section class="screen scroll">'+titleBar('Portes du juge déporté')+'<p class="home-sub">Choisissez de une à cinq portes.</p>'+config().doors.map(g=>'<label class="check-label"><input type="checkbox" data-delegate-gate="'+g+'">Porte '+g+'</label>').join('')+'<button id="delegate-next" class="dark">Continuer</button></section>');bindBar(showPosts);
 bind('delegate-next',()=>{setup.gates=[...$('app').querySelectorAll('[data-delegate-gate]:checked')].map(e=>+e.dataset.delegateGate);if(!setup.gates.length||setup.gates.length>5)return toast('Choisissez de une à cinq portes.');identify();});
}
const oldIdentify=identify;
identify=function(){oldIdentify();if(setup.delegated){$('app').querySelector('.home-sub').textContent='Juge déporté';bind('identity-back',delegateSetup);bind('nav-back',delegateSetup);}};
openGate=function(g){const v=field(g);if(!v||v.value==null)return toast('Renseignez d’abord cette pénalité.');if(M.blocked(course(),bib,g,state.discipline))return toast('Fiche bloquée par le signalement.');openEditor(g,M.locked(course(),bib,g));};
function openPalette(g,values,anchor){
 if(M.locked(course(),bib,g))return toast('Pénalité protégée avec sa justification.');if(M.blocked(course(),bib,g,'slalom'))return;
 paletteCleanup?.();const ownerBib=bib,box=anchor.getBoundingClientRect(),device=$('app').parentElement,frame=device.getBoundingClientRect();
 const palette=document.createElement('div');palette.className='penalty-palette';palette.setAttribute('role','dialog');palette.setAttribute('aria-label','Pénalité porte '+g);
 const width=Math.max(50,Math.min(box.width,110)),height=Math.max(40,Math.min(box.height,64));
 palette.style.width=width+'px';palette.style.maxHeight=(frame.height-24)+'px';palette.style.left=Math.max(4,Math.min(frame.width-width-15,box.left-frame.left+box.width/2-width/2))+'px';palette.style.top=Math.max(4,Math.min(frame.height-height*values.length-18,box.top-frame.top+box.height/2-height*values.length/2))+'px';
 values.forEach(value=>{const b=document.createElement('button');b.textContent=value==null?'':value;b.className=value==null?'blank':'p'+value;b.style.height=height+'px';b.setAttribute('aria-label',value==null?'Supprimer la pénalité':'Choisir '+value);b.onclick=()=>{paletteCleanup();if(ownerBib===bib&&value!==(field(g)?.value??null))setPenalty(g,value);};palette.append(b);});
 device.append(palette);const abort=new AbortController();paletteCleanup=()=>{palette.remove();abort.abort();paletteCleanup=null;};
 document.addEventListener('pointerdown',e=>{if(!palette.contains(e.target))paletteCleanup?.();},{signal:abort.signal});document.addEventListener('keydown',e=>{if(e.key==='Escape')paletteCleanup?.();},{signal:abort.signal});palette.firstElementChild.focus();
}
bindButtons=function(){for(const g of gates()){
 hold($('door-'+g),()=>openGate(g),()=>openGate(g));
 const eye=$('eye-'+g);if(eye){eye.onclick=e=>{e.stopPropagation();openEditor(g,true);};eye.onpointerdown=eye.onpointerup=e=>e.stopPropagation();eye.tabIndex=0;eye.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();e.stopPropagation();openEditor(g,true);}};}
 for(const n of [50,2,0])bind('choice-'+g+'-'+n,()=>{if(field(g)?.value===n)openPalette(g,[n,null],$('choice-'+g+'-'+n));else setPenalty(g,n);});
}};
const oldBindSheets=bindSheets;
bindSheets=function(){oldBindSheets();for(const g of gates()){
 const value=$('value-'+g);if(value)hold(value,()=>beginCorrection(g),()=>openPalette(g,[0,2,50,null],value));
 const ink=inks.find(i=>i.canvas.id==='pad-'+g);if(ink)ink.options.onTap=()=>openPalette(g,[0,2,50,null],ink.canvas);
}};
openEditor=function(g,readOnly=false,ja=false){
 const original=field(g);if(!original||original.value===null)return toast('Aucune pénalité à consulter.');
 readOnly=readOnly||M.locked(course(),bib,g);editor={gate:g,original:clone(original),data:readOnly?clone(original):M.beginEditor(course(),bib,g),readOnly,ja,tab:'schema',crossMode:false,scrollY:0};
 if(!readOnly)persist();screen='editor';renderEditor();
};
renderEditor=function(){
 const e=editor,g=e.data,label=e.readOnly?(e.ja?'Recherche':'Revenir'):'Valider';
 setView('<section class="screen justification current-editor"><div class="identifiers"><div class="identifier bib">DOSSARD<strong>'+bib+'</strong></div><div class="identifier">PORTE<strong>'+esc(gateLabel(e.gate))+'</strong></div><div class="identifier penalty p'+g.value+'">Pénalité<strong>'+g.value+'</strong></div>'+(e.readOnly?'':'<button id="cross-tool" class="cross-tool '+(e.crossMode?'active':'')+'" aria-label="Croix rouge" aria-pressed="'+e.crossMode+'">×</button>')+'<button id="editor-back" class="'+(e.readOnly?'back':'validate-button')+'">'+(e.readOnly?'← ':'✓ ')+label+'</button></div><div class="editor-status">'+(e.readOnly?'Consultation seule':'Dessin actif')+'</div><div class="editor-scroll side-'+state.scrollSide+'"><div class="editor-viewport" tabindex="0" aria-label="Dessin puis notes de justification"><div class="editor-content"><div class="drawing-surround"><div class="drawing-surface"><img src="./template.svg" alt="Schéma à justifier"><canvas id="diagram-canvas" aria-label="Dessin de justification"></canvas></div></div>'+(g.value===50?'<div class="fifty-row"><button id="reason" class="purple" '+(e.readOnly?'disabled':'')+'>Aʙ</button><span>'+esc(reasonSummary(g.reason))+'</span></div>':'')+'<div class="notes-surface"><div class="note-text">'+esc(noteDisplay(g))+'</div><canvas id="notes-canvas" aria-label="Notes manuscrites"></canvas></div></div></div><div class="scroll-rail"><button id="scroll-up" aria-label="Défiler vers le haut">▲</button><div class="scroll-track"><button id="scroll-thumb" aria-label="Curseur de défilement" role="slider" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0">≡</button></div><button id="scroll-down" aria-label="Défiler vers le bas">▼</button></div></div><div class="fixed-editor-actions">'+(e.readOnly?(g.audio?'<button id="audio" class="audio">▶ Écouter l’audio</button>':''):'<button id="undo" class="purple">↶ Annuler le trait</button><button id="keyboard" class="keyboard">Clavier</button><button id="audio" class="audio '+(recorder?'recording':'')+'">'+(recorder?'■ Arrêter':g.audio?'♪ Audio':'Audio')+'</button>')+'</div><button id="editor-bottom" class="editor-bottom '+(e.readOnly?'back':'validate-button')+'">'+(e.readOnly?'← ':'✓ ')+label+'</button></section>');
 bind('editor-back',leaveEditor);bind('editor-bottom',leaveEditor);bind('cross-tool',()=>{e.crossMode=!e.crossMode;$('cross-tool').classList.toggle('active',e.crossMode);$('cross-tool').setAttribute('aria-pressed',String(e.crossMode));});bind('reason',chooseReason);
 bind('keyboard',()=>{e.tab='notes';editText();});bind('audio',audioAction);bind('undo',()=>{(e.tab==='notes'?g.notesInk:g.strokes).pop();inks.forEach(i=>i.redraw());updateDraftCaption();});
 const viewport=$('app').querySelector('.editor-viewport');
 for(const [id,data,tab]of [['diagram-canvas',g.strokes,'schema'],['notes-canvas',g.notesInk,'notes']])inks.push(new CanvasInk($(id),data,{readOnly:e.readOnly,panTarget:viewport,mode:()=>tab==='schema'&&e.crossMode?'cross':'pen',onStart:()=>{e.tab=tab;},onEnd:updateDraftCaption}));
 viewport.scrollTop=e.scrollY;setupScroll(viewport,e);
};
function setupScroll(view,e){
 const thumb=$('scroll-thumb'),track=thumb.parentElement;let dragging=null;
 const sync=()=>{const range=Math.max(0,view.scrollHeight-view.clientHeight),height=Math.max(48,Math.min(72,track.clientHeight*view.clientHeight/Math.max(1,view.scrollHeight)));thumb.style.height=Math.min(track.clientHeight,height)+'px';thumb.style.top=(range?view.scrollTop/range*(track.clientHeight-thumb.offsetHeight):0)+'px';thumb.setAttribute('aria-valuenow',String(Math.round(range?100*view.scrollTop/range:0)));e.scrollY=view.scrollTop;if(view.scrollTop<=0)e.tab='schema';else if(view.scrollTop>=range-1)e.tab='notes';updateEditorStatus();};
 view.onscroll=sync;
 bind('scroll-up',()=>{view.scrollTop-=view.clientHeight*2/3;sync();});bind('scroll-down',()=>{view.scrollTop+=view.clientHeight*2/3;sync();});
 thumb.onpointerdown=event=>{event.preventDefault();thumb.setPointerCapture(event.pointerId);dragging={y:event.clientY,scroll:view.scrollTop};};
 thumb.onpointermove=event=>{if(!dragging)return;view.scrollTop=dragging.scroll+(event.clientY-dragging.y)*(view.scrollHeight-view.clientHeight)/Math.max(1,track.clientHeight-thumb.offsetHeight);sync();};
 thumb.onpointerup=thumb.onpointercancel=()=>{dragging=null;};
 thumb.onkeydown=event=>{if(['ArrowDown','ArrowUp','PageDown','PageUp','Home','End'].includes(event.key)){event.preventDefault();view.scrollTop=event.key==='Home'?0:event.key==='End'?view.scrollHeight:view.scrollTop+(event.key.endsWith('Down')?1:-1)*view.clientHeight*.65;sync();}};
 const observer=new ResizeObserver(sync);observer.observe(view);observer.observe(track);scrollCleanup=()=>observer.disconnect();sync();
}
function updateEditorStatus(){if(editor){const s=$('app').querySelector('.editor-status');if(s)s.textContent=editor.readOnly?'Consultation seule':(editor.tab==='notes'?'Notes actives':'Dessin actif')+(editorChanged()?' · brouillon sauvegardé':'');}}
updateDraftCaption=function(){if(editor&&!editor.readOnly){saveEditor(false);updateEditorStatus();}};
saveEditor=function(){if(!editor||editor.readOnly)return;M.draft(course(),bib,editor.gate,editor.data);persist();};
leaveEditor=function(){
 if(recorder)return toast('Arrêtez l’audio avant de valider.');const e=editor;if(!e)return;clearTimeout(e.saveTimer);
 if(!e.readOnly){try{const queued=M.returnEditor(course(),bib,e.gate,e.data);persist();toast(queued?'Justification en attente · 20 secondes (simulation).':field(e.gate)?.value>0&&!M.hasContent(e.data)?'À justifier · aucune fiche vide envoyée.':'Aucune modification à envoyer.');}catch(error){persist();toast(error.message);}}
 editor=null;if(e.ja)jaSearch();else actionScreen();
};
validateEditor=leaveEditor;
const oldEditText=editText;
editText=async function(){await oldEditText();if(editor){const view=$('app').querySelector('.editor-viewport');if(view)view.scrollTop=view.scrollHeight;}};
menu=async function(){
 if(recorder)return toast('Arrêtez l’audio avant de changer de page.');
 const rows=[...(assignment()?.role==='slalom'?[['display','Affichage des pénalités · '+(state.mode==='fiches'?'Fiches':'Boutons')]]:[]),['scroll','Barre de défilement · '+(state.scrollSide==='left'?'gauche':'droite')],['help','Aide · saisir, corriger et justifier'],['roles','Choix de la fonction'],...(assignment()&&assignment().role!=='ja'?[['name','Modifier le nom du juge'],['release','Libérer le poste']]:[]),['home','Accueil'],['network',state.online?'Simuler une coupure Wi-Fi':'Rétablir le Wi-Fi simulé'],['reset','Réinitialiser la démonstration']];
 const choice=await modal('Options','<div class="choice-grid">'+rows.map(([id,text])=>'<button id="menu-'+id+'">'+esc(text)+'</button>').join('')+'</div>',[['Fermer',null]]);
 if(choice==='scroll'){const side=await modal('Position de la barre de défilement','<p>Pour les justifications et la consultation JA.</p>',[['Gauche','left'],['Droite','right']]);if(side){state.scrollSide=side;persist();refreshCurrent();}}
 else if(choice==='display'){const mode=await modal('Affichage des pénalités Slalom','', [['Fiches · écriture','fiches'],['Boutons · par défaut','boutons']]);if(mode){state.mode=mode;persist();actionScreen();}}
 else if(choice==='help')help();else if(choice==='roles')roles();else if(choice==='home')home();else if(choice==='reset')resetAll();
 else if(choice==='network'){state.online=!state.online;persist();refreshCurrent();toast(state.online?'Connexion fictive rétablie.':'Coupure fictive : toutes les saisies restent locales.');}
 else if(choice==='release'){if(await confirmLocal('Libérer le poste ?','Les fiches et les demandes en attente de cette démo sont conservées.')){state.assignment=null;persist();home();}}
 else if(choice==='name'){const ok=await modal('Modifier le nom du juge','<label class="form-field">Nom<input id="rename-judge" maxlength="70" value="'+esc(assignment().judge)+'"></label>',[['Annuler',false],['Enregistrer',true,'dark']]);if(ok&&$('rename-judge').value.trim()){assignment().judge=$('rename-judge').value.trim();persist();actionScreen();}}
};
help=function(){return modal('Essayer TRAPS 2.0 · APK160','<ol><li>Choisissez une fonction, un poste et votre nom. Les boutons 50, 2 et 0 sont la présentation initiale.</li><li>Toucher une autre valeur corrige immédiatement. Retoucher la valeur choisie propose cette valeur ou le blanc pour effacer.</li><li>Dans le mode Fiches, écrire reconnaît le signe ; un appui sans tracé ouvre la palette.</li><li>Toucher le numéro de porte ouvre sa justification immédiatement, sans attendre les autres portes.</li><li>Les notes sont sous le schéma. Tirer le curseur ou défiler avec deux doigts ; Annuler le trait agit sur la zone active.</li><li>Valider, en haut ou en bas, sauvegarde puis revient. La justification attend 20 secondes ; rouvrir suspend cette attente.</li><li>Les pénalités attendent séparément 3 secondes par lot de dossard. Une correction ne repousse pas ce délai.</li><li>L’œil consulte sans renvoyer. Pénalité et justification se cadenassent ensemble après arrivée + 10 minutes dans cet essai.</li><li>Flèches, liste positionnée au dossard courant ou swipe au doigt permettent de changer de concurrent.</li><li>Une absence ou un dessalage s’annule par le bandeau, aussi hors ligne. Courrier rouge et pouce jaune suivent les messages ; le triangle indique un refus non lu.</li></ol><p>Tout est fictif et local. La simulation ne valide ni le réseau ni les ACK du logiciel de course. L’audio est facultatif.</p>',[['Fermer',null,'dark']]);};
const oldMaybeMessage=maybeMessage;
maybeMessage=function(){if(['slalom','cross'].includes(assignment()?.role))oldMaybeMessage();};
// Small, bounded simulated receipt pass: it never generates a result or makes a request.
setInterval(()=>{
 let changed=false;for(const c of Object.values(state.courses))changed=M.settle(c,state.online)||changed;
 if(changed){persist();updateContext();}
 if(editor&&!editor.readOnly&&M.locked(course(),bib,editor.gate)){saveEditor();const e=editor;const job=course().delivery.sheets[M.key(bib,e.gate)];if(job)job.editing=false;editor=null;persist();actionScreen();toast('Justification protégée · brouillon conservé.');}
},500);
// Separate taps, strokes, two-finger panning and cancelled gestures.
const inkDown=CanvasInk.prototype.down,inkMove=CanvasInk.prototype.move,inkUp=CanvasInk.prototype.up;
CanvasInk.prototype.abort=function(){if(this.active){this.active=null;drawing=Math.max(0,drawing-1);}this.redraw();};
CanvasInk.prototype.down=function(event){
 this.fingers??=new Map();
 if(event.pointerType==='touch'&&this.options.panTarget){
  this.fingers.set(event.pointerId,event.clientY);
  if(this.fingers.size>=2){this.panning=true;this.abort();this.panY=[...this.fingers.values()].reduce((a,b)=>a+b,0)/this.fingers.size;this.canvas.setPointerCapture(event.pointerId);event.preventDefault();return;}
 }
 inkDown.call(this,event);
};
CanvasInk.prototype.move=function(event){
 if(this.fingers?.has(event.pointerId))this.fingers.set(event.pointerId,event.clientY);
 if(this.panning){event.preventDefault();const y=[...this.fingers.values()].reduce((a,b)=>a+b,0)/Math.max(1,this.fingers.size);this.options.panTarget.scrollTop+=this.panY-y;this.panY=y;return;}
 inkMove.call(this,event);
};
CanvasInk.prototype.up=function(event){
 this.fingers?.delete(event.pointerId);
 if(this.panning){event.preventDefault();this.panY=[...this.fingers.values()].reduce((a,b)=>a+b,0)/Math.max(1,this.fingers.size);if(!this.fingers.size)this.panning=false;return;}
 if(event.type==='pointercancel'){this.abort();return;}
 if(this.active&&this.pointer===event.pointerId&&this.options.onTap){
  const first=this.active.points[0],last=this.point(event),distance=Math.max(...this.active.points.concat([last]).map(p=>Math.hypot((p[0]-first[0])*this.width,(p[1]-first[1])*this.height)));
  if(distance<6){this.abort();this.options.onTap();return;}
 }
 inkUp.call(this,event);
};
home();
})();
