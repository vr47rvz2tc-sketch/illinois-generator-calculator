window.CALC_CONFIG={"presets": {"winter": {"name": "Illinois winter essentials — gas heat", "items": ["furnace", "sump", "fridge", "freezer", "gaswater", "internet", "lights"]}, "winterWell": {"name": "Illinois winter outage — rural well", "items": ["furnace", "sump", "well", "fridge", "freezer", "gaswater", "internet", "lights"]}, "summer": {"name": "Illinois summer essentials — no central A/C", "items": ["sump", "fridge", "freezer", "internet", "lights"]}, "summerAc": {"name": "Illinois summer outage — with central A/C", "items": ["sump", "fridge", "freezer", "ac", "gaswater", "internet", "lights"]}, "whole": {"name": "Whole-house summer — A/C, well and electric water", "items": ["sump", "well", "fridge", "freezer", "ac", "water", "internet", "lights", "microwave"]}}, "appliances": [{"id": "furnace", "name": "Gas furnace blower"}, {"id": "sump", "name": "Sump pump (1/2 HP)"}, {"id": "well", "name": "Well pump (1/2 HP, 240V)"}, {"id": "fridge", "name": "Refrigerator"}, {"id": "freezer", "name": "Freezer"}, {"id": "ac", "name": "Central air conditioner (3 ton)"}, {"id": "water", "name": "Electric water heater"}, {"id": "gaswater", "name": "Gas water heater controls"}, {"id": "internet", "name": "Modem and Wi-Fi router"}, {"id": "lights", "name": "LED lighting"}, {"id": "microwave", "name": "Microwave"}, {"id": "medical", "name": "CPAP or small medical device"}]};

(function(){
"use strict";
const $=id=>document.getElementById(id);
const form=$("calc-form");
if(!form) return;
const cfg=window.CALC_CONFIG;
const n=(v,d=1)=>Number.isFinite(v)?v.toLocaleString("en-US",{maximumFractionDigits:d,minimumFractionDigits:0}):"—";
const money=v=>v.toLocaleString("en-US",{style:"currency",currency:"USD"});
const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
function set(id,v){const el=$(id);if(el)el.value=String(v);}
function read(){
 const v={},errors=[];
 form.querySelectorAll("[data-input]").forEach(el=>{
   el.removeAttribute("aria-invalid");
   if(el.type==="checkbox"){v[el.id]=el.checked;return;}
   if(el.type!=="number"){v[el.id]=el.value;return;}
   const inactive=el.closest("[data-active]")?.getAttribute("data-active")==="false";
   const x=el.value.trim()===""?NaN:Number(el.value);
   const min=el.min===""?-Infinity:Number(el.min),max=el.max===""?Infinity:Number(el.max);
   let bad=!Number.isFinite(x)||x<min||x>max;
   if(!bad&&el.dataset.integer==="true"&&!Number.isInteger(x))bad=true;
   if(bad&&!inactive){
      const label=form.querySelector('label[for="'+el.id+'"]');
      errors.push((label?label.textContent.trim():el.id)+" must be "+(el.dataset.integer==="true"?"a whole number ":"a number ")+"from "+min+" to "+max+".");
      el.setAttribute("aria-invalid","true");
   }
   v[el.id]=x;
 });
 return {v,errors};
}
function table(headers,rows,selected=-1){
 return '<div class="table-wrap"><table><thead><tr>'+headers.map(h=>'<th scope="col">'+esc(h)+'</th>').join("")+'</tr></thead><tbody>'+
 rows.map((r,i)=>'<tr'+(i===selected?' class="selected"':'')+'>'+r.map(c=>'<td>'+esc(c)+'</td>').join("")+'</tr>').join("")+'</tbody></table></div>';
}
function render(){
 if(window.syncVisibility)window.syncVisibility();
 const {v,errors}=read();
 if(!errors.length&&window.extraValidate)errors.push(...window.extraValidate(v));
 const err=$("errors");
 if(errors.length){
   err.hidden=false;err.innerHTML="<strong>Check your inputs</strong><ul>"+errors.map(e=>"<li>"+esc(e)+"</li>").join("")+"</ul>";
   $("result-body").hidden=true;window.lastResult=null;return;
 }
 err.hidden=true;err.innerHTML="";
 const r=window.calculate(v);
 window.lastResult=r;
 $("result-body").hidden=false;
 $("result-label").textContent=r.label;
 $("result-big").textContent=r.big;
 $("result-sub").textContent=r.sub;
 $("metrics").innerHTML=r.metrics.map(m=>'<div class="metric"><dt>'+esc(m[0])+'</dt><dd>'+esc(m[1])+'</dd></div>').join("");
 $("notices").innerHTML=(r.notices||[]).map(t=>'<p class="notice">'+esc(t)+'</p>').join("");
 $("comparison").innerHTML=r.comparisons||"";
}
window.startCalc=function(){
 form.addEventListener("input",e=>{if(window.onChange)window.onChange(e.target.id,e.type);render();});
 form.addEventListener("change",e=>{render();});
 form.addEventListener("submit",e=>{e.preventDefault();render();});
 form.addEventListener("reset",()=>setTimeout(()=>{if(window.onReset)window.onReset();render();},0));
 $("print")?.addEventListener("click",()=>window.print());
 render();
};
Object.assign(window,{ui:{$,set,n,money,esc,table,render,cfg}});
})();


(function(){
const {$,set,n,money,table}=ui,cfg=ui.cfg;
const portable=[[2200,2500],[3500,4500],[5000,6250],[7500,9500],[10000,12500],[12000,15000]];
const standby=[10000,14000,18000,20000,22000,24000,26000,30000,36000,48000];
window.syncVisibility=()=>{
 for(const a of cfg.appliances){
   const on=$("on_"+a.id).checked;
   const box=$("box_"+a.id);
   box.querySelector(".appliance-fields").setAttribute("data-active",String(on));
   box.querySelector(".appliance-fields").hidden=!on;
 }
 $("preset-note").textContent="Appliance wattages are editable examples. Use nameplate ratings or measured values for your equipment.";
};
window.onChange=id=>{
 if(id==="scenario"){
   const p=cfg.presets[$("scenario").value];
   if(p)for(const a of cfg.appliances)$("on_"+a.id).checked=p.items.includes(a.id);
 }else if(id.startsWith("on_"))set("scenario","custom");
};
window.extraValidate=v=>{
 const errors=[];
 for(const a of cfg.appliances){
   if(v["on_"+a.id]&&v["start_"+a.id]<v["run_"+a.id]){
     errors.push(a.name+": starting watts must be at least as high as running watts.");
     $("start_"+a.id).setAttribute("aria-invalid","true");
   }
 }
 return errors;
};
window.calculate=v=>{
 let running=0,average=0,extra=0,largest="None",count=0;
 for(const a of cfg.appliances){
   if(!v["on_"+a.id])continue;
   const q=v["qty_"+a.id],r=v["run_"+a.id],s=v["start_"+a.id],d=v["duty_"+a.id]/100;
   running+=q*r;average+=q*r*d;count+=q;
   if(s-r>extra){extra=s-r;largest=a.name;}
 }
 const peak=running+extra;
 const required=running*(1+v.margin/100);
 const altitude=Math.max(0,1-Math.max(0,v.altitude-1000)/1000*.03);
 const fuels={
 gasoline:{name:"Gasoline",unit:"gal",btu:120214,penalty:1},
 propane:{name:"Propane",unit:"gal",btu:91500,penalty:1.1},
 naturalgas:{name:"Natural gas",unit:"cu ft",btu:1000,penalty:1.1}
 };
 function choose(type,fuel){
   if(type==="portable"&&fuel==="naturalgas")return {unavailable:true};
   if(type==="standby"&&fuel==="gasoline")return {unavailable:true};
   const derate=altitude*((type==="portable"&&fuel==="propane")||(type==="standby"&&fuel==="naturalgas")?.9:1);
   if(running===0)return {none:true};
   const list=type==="portable"?portable:standby.map(s=>[s,s]);
   for(const [rated,surge] of list){
     if(rated*derate+1e-8>=required&&surge*derate+1e-8>=peak){
       const load=average/(rated*derate);
       // Full-load gasoline-equivalent input: 0.13 gal/hour per rated kW.
       // Portable units use a slightly higher consumption factor than standby units.
       const fullGas=rated/1000*.13*(type==="portable"?1:.9);
       const gasHour=fullGas*(.35+.65*load);
       const f=fuels[fuel];
       const perHour=gasHour*120214/f.btu*f.penalty;
       const day=perHour*v.hours;
       return {rated,surge,available:rated*derate,availableSurge:surge*derate,load,perHour,day,three:day*3,cylinders:fuel==="propane"?Math.ceil(day*3/4.7-1e-9):null};
     }
   }
   return {exceeds:true};
 }
 const all={};
 for(const f of Object.keys(fuels))all[f]={portable:choose("portable",f),standby:choose("standby",f)};
 const selected=all[v.fuel];
 const kw=g=>g.unavailable?"Not typical":g.none?"—":g.exceeds?"Above listed sizes":n(g.rated/1000,1)+" kW";
 const notices=[];
 if(running===0)notices.push("Select at least one appliance with a positive running wattage.");
 if(v.fuel==="naturalgas")notices.push("Natural gas is modeled for a permanently installed standby generator. Some portable tri-fuel models also accept natural gas; check the specific model's ratings.");
 if(v.fuel==="gasoline")notices.push("Gasoline is modeled for portable generators only. Store gasoline only in approved containers and shut the generator down to cool before refueling.");
 if(selected.portable.exceeds||selected.standby.exceeds)notices.push("One or more options exceed the generator sizes listed here. Remove large loads, use load management, or have an electrician design a larger system.");
 if(v.on_ac)notices.push("Central air conditioning has a large starting surge. A compatible soft starter or load-management system may reduce the required generator size; enter the revised starting watts above.");
 if(v.on_well||v.on_ac||v.on_water)notices.push("Your selection includes equipment that commonly needs 240V. Confirm that the generator and transfer equipment provide 120/240V.");
 const fuelRows=[];
 for(const [f,info] of Object.entries(fuels)){
   for(const type of ["portable","standby"]){
     const g=all[f][type];
     if(g.unavailable)continue;
     const valid=g.rated!==undefined;
     fuelRows.push([info.name+" — "+type,kw(g),valid?n(g.day,1)+" "+info.unit:"—",valid?n(g.three,1)+" "+info.unit:"—"]);
   }
 }
 let connection="—";
 if(running>0){
   const p=selected.portable;
   if(p.rated){
     if(p.rated<=3600&&!v.on_well&&!v.on_ac&&!v.on_water)connection="Use appropriately rated cords or a listed connection; check voltage.";
     else if(p.rated<=7200)connection="30A, 120/240V inlet class (7,200 W nominal)";
     else if(p.rated<=12000)connection="50A, 120/240V inlet class (12,000 W nominal)";
     else connection="Have the connection sized by an electrician";
   }else connection=v.fuel==="naturalgas"?"Standby automatic transfer switch":"Standby or engineered connection";
 }
 const fallback=v.fuel==="gasoline"&&selected.portable.exceeds;
 const primary=fallback?all.propane.standby:v.fuel==="naturalgas"?selected.standby:(selected.portable.rated?selected.portable:selected.standby);
 const primaryType=primary===selected.portable?"portable":"standby";
 const f=fuels[fallback?"propane":v.fuel];
 if(fallback)notices.unshift("This load exceeds the listed portable gasoline generators. The main recommendation and fuel estimate show a propane standby generator instead.");
 const valid=primary.rated!==undefined;
 return {
 label:running===0?"Generator sizing":"Recommended "+(primaryType==="portable"?"portable":"standby")+" generator",
 big:running===0?"Select appliances":kw(primary),
 sub:running===0?"Choose a preset or select individual loads.":"Sized for "+f.name.toLowerCase()+", including a "+n(v.margin,0)+"% margin on running watts.",
 metrics:[
 ["Total running watts",n(running,0)+" W"],
 ["Peak starting watts",n(peak,0)+" W"],
 ["Running watts with margin",n(required,0)+" W"],
 ["Average watts while operating",n(average,0)+" W"],
 ["Portable generator",kw(selected.portable)],
 ["Standby generator",kw(selected.standby)],
 [f.name+" — 24 hours",valid?n(primary.day,1)+" "+f.unit:"—"],
 [f.name+" — 72 hours",valid?n(primary.three,1)+" "+f.unit:"—"],
 ["Energy used in 24 hours",n(average*v.hours/1000,2)+" kWh"],
 ["Propane cylinders — 72 hours",(()=>{const p=all.propane.portable.rated?all.propane.portable:all.propane.standby;return p.rated?n(p.cylinders,0)+" × 20 lb":"—"})()]
 ],
 notices,
 comparisons:'<h3>Fuel estimates by generator type</h3>'+table(["Fuel and generator","Size","24 hours","72 hours"],fuelRows)+'<p class="hint">Largest additional starting load: '+ui.esc(largest)+(extra?" (+"+n(extra,0)+" W).":".")+' Portable connection: '+ui.esc(connection)+'. Propane cylinder count uses the portable propane generator when available, otherwise the propane standby generator.</p>',
 data:{running,average,extra,peak,required,altitude,all,selected,primaryType}
 };
};
startCalc();
})();
