/* Disposable display index; never used for acknowledgements or selection. */
(function(root){
 'use strict';
 function create(){
  let token=null,legacy=true,ranks=new Map(),sources=new Map();
  function receive(value,race){
   const valid=value?.schema===1&&value.race===race&&Number.isInteger(value.revision)&&Array.isArray(value.order)&&Array.isArray(value.periods);
   const next=valid?JSON.stringify([race,value.revision]):JSON.stringify([race,'legacy']);
   if(next===token)return false;
   token=next;legacy=!valid;ranks=new Map();sources=new Map();
   if(valid){
    value.order.forEach((bib,i)=>ranks.set(bib,i));
    for(const period of value.periods)for(const judge of period.judges||[]){
     const key=JSON.stringify([period.device,judge.name,'Juge déporté']);
     if(!sources.has(key))sources.set(key,[]);
     sources.get(key).push({gates:new Set(judge.gates),first:ranks.get(period.firstBib),last:period.releasedAt===null?Infinity:ranks.get(period.lastBib)});
    }
   }
   return true;
  }
  function visible(source,bib,gate){
   if(legacy)return true;
   const rank=ranks.get(bib);
   return rank!==undefined&&(sources.get(source)||[]).some(p=>p.gates.has(gate)&&p.first!==undefined&&rank>=p.first&&p.last!==undefined&&rank<=p.last);
  }
  return {receive,visible};
 }
 const api={create};if(typeof module==='object'&&module.exports)module.exports=api;else root.DelegateColumns=api;
})(globalThis);
