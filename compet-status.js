/* Optional ABS/DES destination. Existing CompetFFCK polling supplies its status. */
(()=>{
 'use strict';
 const AVAILABLE=false;
 function mount(dialog){
  if(!AVAILABLE){dialog.classList.add('compet-status-disabled');return null;}
  const section=el('section',undefined,'compet-link-section compet-status-section');section.setAttribute('aria-label','Absences et dessalages vers le PC Chrono');
  const heading=el('div',undefined,'compet-link-heading'),title=el('h3','Absences / dessalages'),badge=el('span','Non activé','compet-link-badge');heading.append(title,badge);section.append(heading,el('p','PC Chrono · DNS / DNF','compet-link-caption'));
  const host=el('input'),port=el('input');host.setAttribute('aria-label','IP du PC Chrono');host.placeholder='192.168.1.…';port.type='number';port.min=1;port.max=65535;port.value=7013;port.setAttribute('aria-label','Port ABS / DES');
  const fields=el('div',undefined,'compet-connection-fields');for(const [text,input]of [['IP du PC Chrono',host],['Port',port]]){const label=el('label');label.append(el('span',text),input);fields.append(label);}section.append(fields);
  const status=el('p','Récepteur Chrono à configurer','compet-link-state'),feedback=el('p',undefined,'compet-test-feedback');status.setAttribute('role','status');feedback.setAttribute('role','status');section.append(status,feedback);
  const actions=el('div',undefined,'compet-status-actions'),test=el('button','Tester sans transmettre'),pause=el('button','Mettre ABS / DES en pause'),save=el('button','Activer ABS / DES','compet-link-primary');pause.disabled=true;actions.append(test,pause,save);section.append(actions);dialog.append(section);
  const retry=el('button','Réessayer les refus','compet-status-retry');retry.hidden=true;section.append(retry);
  let value=null,initialized=false,busy=false;
  const report=(text,ok)=>{feedback.textContent=text;feedback.classList.toggle('connection-success',ok);feedback.classList.toggle('connection-failure',!ok);feedback.setAttribute('role',ok?'status':'alert');};
  const controls=()=>{const archived=typeof viewArchive!=='undefined'&&!!viewArchive;test.disabled=busy||archived;save.disabled=busy||archived;pause.disabled=busy||archived||!value?.active;retry.disabled=busy||archived||!value?.active;};
  function receive(next){
   if(!next){badge.textContent='Indisponible';status.textContent='Récepteur ABS / DES à mettre à jour';save.disabled=true;test.disabled=true;pause.disabled=true;return;}
   value=next;
   retry.hidden=!next.refused;
   if(!initialized){host.value=next.config?.host||'';port.value=next.config?.port||7013;initialized=true;}
   const active=!!next.active,review=!!next.config?.needsConfirmation;
   badge.textContent=active?'Actif':review?'À reprendre':next.config?.host?'En pause':'Non activé';badge.classList.toggle('compet-link-ready',active);badge.classList.toggle('compet-link-stopped',review);
   status.textContent=(active?'DNS / DNF activés':review?'Reprise nécessaire':'DNS / DNF arrêtés')+' · '+(next.pending||0)+' en attente · '+(next.completed??next.written??0)+' traités'+(next.refused?' · '+next.refused+' refusés':'')+(next.error?' · '+next.error:'');
   if(next.lastRefusal)status.textContent+=' · Dossard '+next.lastRefusal.bib+' : '+next.lastRefusal.reason;
   if(next.waiting)status.textContent+=' · Dossard '+next.waiting.bib+' : '+next.waiting.reason;
   save.textContent=review?'Reprendre ABS / DES':active?'Enregistrer ABS / DES':'Activer ABS / DES';controls();
  }
  test.onclick=async()=>{busy=true;controls();report('Test du récepteur…',true);try{const result=await sessionCommand('compet-status-test',{host:host.value.trim(),port:Number(port.value)});report(result.message,true);}catch(e){report('Test échoué : '+e.message,false);}finally{busy=false;controls();}};
  pause.onclick=async()=>{if(!value)return;const saved={race:value.config.race,host:value.config.host,port:value.config.port,enabled:false};busy=true;controls();try{receive(await sessionCommand('compet-status-config',saved));report('ABS / DES en pause · stock conservé',true);}catch(e){report('Pause non effectuée : '+e.message,false);}finally{busy=false;controls();}};
  retry.onclick=async()=>{if(!value||!window.confirm('Réessayer les '+value.refused+' refus ABS / DES ?'))return;const reviewed={race:value.config.race,confirmation:'REESSAYER LES REFUS ABS DES'};busy=true;controls();try{receive(await sessionCommand('compet-status-retry',reviewed));report('Refus remis en attente',true);}catch(e){report('Nouvelle tentative non effectuée : '+e.message,false);}finally{busy=false;controls();}};
  save.onclick=async()=>{
   const reviewed={race:sessionState.active?.id,host:host.value.trim(),port:Number(port.value),enabled:true,confirmation:'ACTIVER ABSENCES ET DESSALAGES'};
   if(!reviewed.race){report('Ouvrir une course active dans Jugement',false);return;}
   if(!window.confirm('Transmettre les absences (DNS), dessalages (DNF) actuels et leurs annulations au PC Chrono '+reviewed.host+':'+reviewed.port+' ?'))return;
   busy=true;controls();try{receive(await sessionCommand('compet-status-config',reviewed));report('Transmission ABS / DES activée',true);}catch(e){report('Activation non effectuée : '+e.message,false);}finally{busy=false;controls();}
  };
  return {receive,section};
 }
 window.CompetStatusConnection={available:AVAILABLE,mount};
})();
