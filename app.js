const $=id=>document.getElementById(id);
const fmt=(n,d=2)=>Number.isFinite(n)?new Intl.NumberFormat('fi-FI',{maximumFractionDigits:d,minimumFractionDigits:0}).format(n):'—';
let drugs=[];
let current=null;
const categories=['Kaikki','Esilääkitys','Induktio','Kipulääkkeet','Antidootit','Pahoinvointi','Hätälääkkeet'];
const weight=()=>Number($('weight').value.trim().replace(',', '.'));
const validWeight=()=> $('weight').value!==''&&Number.isFinite(weight())&&weight()>0&&weight()<=300;
function loadSettings(){try{const x=JSON.parse(localStorage.getItem('yhdistelma-settings')||'{}');if(x.theme)document.documentElement.dataset.theme=x.theme;}catch{}}
function saveSettings(){try{localStorage.setItem('yhdistelma-settings',JSON.stringify({theme:document.documentElement.dataset.theme||'light'}))}catch{}}
function updateStatus(){$('connection').textContent=navigator.onLine?'● Online':'● Offline';}
function selectDrug(){const category=$('category').value;const shown=drugs.filter(d=>(category==='Kaikki'||d.category===category));const prev=$('drug').value;$('drug').replaceChildren(...shown.map(d=>new Option(`${d.name}${d.calculable?'':' · tarkista'}`,d.id)));if(shown.some(d=>d.id===prev))$('drug').value=prev;$('count').textContent=`${shown.length} lääkettä`;renderDrug();}
function ceilWarning(value){return value>0.00000001;}
function calculate(d,w){
 if(!d.calculable||!d.concentrationMgMl||!Number.isFinite(d.maxDose))return null;
 const divider=d.denominator==='10kg'?10:d.denominator==='5kg'?5:1;
 let theoreticalMg=w*d.maxDose/divider*(d.doseUnit==='ug'?0.001:1);
 if(d.maxAbsoluteMg!=null)theoreticalMg=Math.min(theoreticalMg,d.maxAbsoluteMg);
 const unroundedMl=theoreticalMg/d.concentrationMgMl;
 const roundedMl=Math.floor(unroundedMl*100+0.1+1e-9)/100;
 const actualMg=roundedMl*d.concentrationMgMl;
 const over=actualMg>theoreticalMg+1e-9;
 const scale=d.doseUnit==='ug'?1000:1;
 const denomScale=divider;
 return {theoreticalMg,unroundedMl,roundedMl,actualMg,over,actualPerKg:actualMg*scale/w*denomScale,idealPerKg:theoreticalMg*scale/w*denomScale,unit:`${d.doseUnit}/${d.denominator}`,deltaMl:roundedMl-unroundedMl,underMeasurable:unroundedMl<0.01};
}
const htmlEsc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function renderDrug(){const d=drugs.find(x=>x.id===$('drug').value);current=d;$('weightError').textContent=(!validWeight()&&$('weight').value!=='')?'Anna paino väliltä 0–300 kg.':'';if(!d){$('drugResult').innerHTML='<div class="empty">Ei hakutuloksia.</div>';return}
 const head=`<div class="resulthead"><h3>${htmlEsc(d.name)}</h3></div><div class="infochips drug-meta"><span class="chip dosage-chip">Annostelu: ${htmlEsc(d.doseText||'—')}</span><span class="chip strength-chip">Vahvuus: ${htmlEsc(d.strength||'—')}</span>${d.maxAbsoluteMg!=null?'<span class="max-chip">(maksimiannos '+fmt(d.maxAbsoluteMg,2)+' mg)</span>':''}</div>`;
 let sourceNotes='';if(d.note && !(d.maxAbsoluteMg!=null && /^max\s*[\d.,]+\s*mg\s*$/i.test(d.note.trim())))sourceNotes+=`<div class="warning">Lähteen huomautus: ${htmlEsc(d.note)}</div>`;if(d.extra)sourceNotes+=`<div class="warning">Lähteen lisätieto: ${htmlEsc(d.extra)}</div>`;if(d.issue)sourceNotes+=`<div class="warning critical"><strong>TARKISTA LÄHDE:</strong> ${htmlEsc(d.issue)}</div>`;
 if(!d.calculable){$('drugResult').innerHTML=head+`<div class="empty">Automaattinen ml-laskenta ei ole käytettävissä tälle riville.</div>`+sourceNotes;return}
 if(!validWeight()){$('drugResult').innerHTML=head+'<div class="empty">Syötä potilaan paino nähdäksesi laskelman.</div>'+sourceNotes;return}
 const c=calculate(d,weight());
 const overText=c.over?`<div class="overword" role="alert">YLI!!!</div>`:'';
 const caution=c.underMeasurable?'<div class="warning critical">Laskennallinen tilavuus on alle 0,01 ml. Tavallinen 0,01 ml:n mittaustarkkuus ei riitä; älä tulkitse 0,0 ml:aa annosteluohjeeksi.</div>':'';
 const overNote=c.over?`<div class="warning critical"><strong>YLITYS:</strong> Pyöristys ylittää laskennallisen enimmäisannoksen ${fmt((c.actualMg-c.theoreticalMg)*(d.doseUnit==='ug'?1000:1),3)} ${htmlEsc(d.doseUnit)}. Ei annostelusuositus.</div>`:'';
 const limit=d.maxAbsoluteMg!=null?`<div class="warning">Laskennassa käytetty absoluuttinen enimmäismäärä: ${fmt(d.maxAbsoluteMg,2)} mg. ${htmlEsc(d.sourceCap||'')}</div>`:'';
 $('drugResult').innerHTML=head+`<div class="dosebox ${c.over?'over':''}">${overText}<div class="dosecaption">Pyöristetty tilavuus · 0,01 ml</div><div class="mainvol">${fmt(c.roundedMl,2)} ml</div><div class="small">Laskennallinen: ${fmt(c.unroundedMl,4)} ml</div></div><div class="dosepairs"><div class="pairtile"><div class="pairlabel">Pyöristetty / laskennallinen annos</div><div class="pairvalue"><span class="${c.over?'red':''}">${fmt(c.actualPerKg,2)}</span> / <span class="calc">${fmt(c.idealPerKg,2)}</span> ${htmlEsc(c.unit)}</div></div><div class="pairtile"><div class="pairlabel">Pyöristetty / laskennallinen kokonaisannos</div><div class="pairvalue totalvalue"><span class="${c.over?'red':''}">${fmt(c.actualMg*(d.doseUnit==='ug'?1000:1),2)}</span> / <span class="calc">${fmt(c.theoreticalMg*(d.doseUnit==='ug'?1000:1),2)}</span> ${htmlEsc(d.doseUnit)}</div></div></div>${overNote}${caution}${limit}${sourceNotes}<p class="disclaimer">Laskenta perustuu annosteluvälin ylärajaan. Pyöristetty tulos ei ole itsenäinen hoito-ohje.</p>`;
}
function renderFluid(){if(!validWeight()){$('fluidResult').innerHTML='<div class="empty">Syötä potilaan paino nähdäksesi nestetarpeen.</div>';return}const w=weight();const day=w<10?w*100:w<=20?1000+(w-10)*50:1500+(w-20)*20;const hour=w<10?w*4:w<=20?40+(w-10)*2:60+(w-20);$('fluidResult').innerHTML=`<div class="resultgrid"><div class="tile"><span>Nestetarve / vrk</span><div class="fluidnumber">${fmt(day,1)}</div><b>ml/vrk</b></div><div class="tile"><span>Nestetarve / h</span><div class="fluidnumber">${fmt(hour,1)}</div><b>ml/h</b></div></div><div class="warning">Painoluokka: ${w<10?'alle 10 kg':w<=20?'10–20 kg':'yli 20 kg'}. Vuorokausi- ja tuntiarvot on laskettu erillisillä lähdekaavoilla, joten ne eivät välttämättä ole täsmälleen samat jaettuna 24:llä.</div>`;}
let activeChildTab='drug';
function renderViews(){
 const group=location.hash==='#lasten'?'lasten':location.hash==='#infuusio'?'infuusio':'home';
 const home=group==='home',children=group==='lasten',infusion=group==='infuusio';
 $('homeView').classList.toggle('hidden',!home);
 $('groupNavigation').classList.toggle('hidden',home);
 $('groupTitle').textContent=children?'Lasten laskurit':infusion?'Infuusiolaskurit':'';
 document.querySelector('.patient').classList.toggle('hidden',home);
 $('age').closest('label').classList.toggle('hidden',infusion);
 $('weight').placeholder=infusion?'Esim. 75':'Esim. 15';
 document.querySelector('.patientgrid').classList.toggle('infusion-weight-only',infusion);
 document.querySelector('.tabs').classList.toggle('hidden',!children);
 $('drugTab').classList.toggle('hidden',!children||activeChildTab!=='drug');
 $('fluidTab').classList.toggle('hidden',!children||activeChildTab!=='fluid');
 $('infusionTab').classList.toggle('hidden',!infusion);
 document.querySelectorAll('.tab').forEach(t=>{const selected=t.dataset.tab===activeChildTab;t.classList.toggle('active',selected);t.setAttribute('aria-selected',String(selected))});
 if(children&&activeChildTab==='fluid')renderFluid();
}
async function init(){loadSettings();updateStatus();window.addEventListener('online',updateStatus);window.addEventListener('offline',updateStatus);
 $('category').replaceChildren(...categories.map(c=>new Option(c,c)));try{const r=await fetch('./drugs.json');if(!r.ok)throw Error('Tietoa ei löydy');drugs=await r.json();selectDrug()}catch(e){$('drugResult').textContent='Lääkedata ei latautunut. Käytä verkkopalvelinta / GitHub Pagesia.'}
 $('category').addEventListener('change',selectDrug);$('drug').addEventListener('change',renderDrug);
 ['weight','age'].forEach(k=>$(k).addEventListener('input',()=>{renderDrug();renderFluid()}));
 document.querySelectorAll('.tab').forEach(b=>b.addEventListener('click',()=>{activeChildTab=b.dataset.tab;renderViews();}));
 window.addEventListener('hashchange',renderViews);
 renderViews();
 $('theme').addEventListener('click',()=>{document.documentElement.dataset.theme=document.documentElement.dataset.theme==='dark'?'light':'dark';saveSettings()});renderFluid();
 if('serviceWorker'in navigator && location.protocol!=='file:')navigator.serviceWorker.register('./sw.js').catch(()=>{});
}
init();
