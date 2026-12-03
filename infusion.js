// Standalone test-only infusion module.
// Medication concentrations and ranges transcribed from Ammatoori/Infuusiolaskuri_PWA.
// Requires independent clinical validation before patient use.
const infusionDrugs=[
 {name:'Remifentanyl 50 µg/ml',conc:50,concUnit:'µg/ml',min:0.05,max:2,unit:'µg/kg/min'},
 {name:'Propofol 20 mg/ml',conc:20,concUnit:'mg/ml',min:1,max:12,unit:'mg/kg/h'},
 {name:'Ketamine 25 mg/ml',conc:25,concUnit:'mg/ml',min:0.5,max:2,unit:'mg/kg/h'},
 {name:'Milrinone 200 µg/ml',conc:200,concUnit:'µg/ml',min:0.25,max:0.75,unit:'µg/kg/min'},
 {name:'Dobutamine 500 µg/ml',conc:500,concUnit:'µg/ml',min:2,max:20,unit:'µg/kg/min'},
 {name:'Noradrenalin 80 µg/ml',conc:80,concUnit:'µg/ml',min:0.01,max:0.5,unit:'µg/kg/min'},
 {name:'Noradrenalin 40 µg/ml',conc:40,concUnit:'µg/ml',min:0.01,max:0.5,unit:'µg/kg/min'},
 {name:'Adrenalin 20 µg/ml',conc:20,concUnit:'µg/ml',min:0.01,max:0.5,unit:'µg/kg/min'}
];
const infEl=id=>document.getElementById(id);
const infFmt=(n,p=3)=>Number.isFinite(n)?new Intl.NumberFormat('fi-FI',{maximumFractionDigits:p}).format(n):'—';
const infParse=s=>/^\s*\d+(?:[.,]\d+)?\s*$/.test(s)?Number(s.trim().replace(',','.')):NaN;
const infToMgKgH=(n,u)=>u==='mg/kg/h'?n:u==='µg/kg/min'?n*60/1000:NaN;
const infMgMl=d=>d.concUnit==='mg/ml'?d.conc:d.conc/1000;
function infClear(){infEl('infResult').innerHTML='';infEl('infError').textContent=''}
function infCalculate(){
 infClear();
 const idx=infEl('infDrug').value;
 if(idx===''){infEl('infDetails').textContent='';infEl('infDoseUnit').textContent='';return}
 const d=infusionDrugs[Number(idx)];
 infEl('infDetails').textContent='Vahvuus: '+infFmt(d.conc)+' '+d.concUnit+' · Lähteen annosväli: '+infFmt(d.min)+'–'+infFmt(d.max)+' '+d.unit;
 infEl('infDoseUnit').textContent='('+d.unit+')';
 const w=infParse(infEl('weight').value);
 if(!Number.isFinite(w)||w<=0||w>300){infEl('infError').textContent='Anna ensin kelvollinen paino (0–300 kg).';return}
 const rawRate=infEl('infRate').value.trim(),rawDose=infEl('infDose').value.trim();
 if(!rawRate&&!rawDose){infEl('infResult').innerHTML='<div class="empty">Syötä nopeus tai tavoiteannos.</div>';return}
 if(rawRate&&rawDose){infEl('infError').textContent='Syötä vain toinen: nopeus tai tavoiteannos.';return}
 const conc=infMgMl(d);
 let mlH,mgH;
 if(rawRate){mlH=infParse(rawRate);if(!Number.isFinite(mlH)||mlH<=0){infEl('infError').textContent='Anna positiivinen nopeus.';return}mgH=mlH*conc}
 else {const dose=infParse(rawDose);if(!Number.isFinite(dose)||dose<=0){infEl('infError').textContent='Anna positiivinen tavoiteannos.';return}mgH=infToMgKgH(dose,d.unit)*w;mlH=mgH/conc}
 const mgKgH=mgH/w,ugKgH=mgKgH*1000,ugKgMin=ugKgH/60;
 const lo=infToMgKgH(d.min,d.unit),hi=infToMgKgH(d.max,d.unit);
 const outside=mgKgH<lo-1e-12||mgKgH>hi+1e-12;
 infEl('infResult').innerHTML=(outside?'<div class="inf-warning" role="alert">VAROITUS: annos on lähteen suositusvälin ulkopuolella.</div>':'')+
 '<div class="inf-results">'+
 '<div class="tile"><span>Nopeus</span><strong>'+infFmt(mlH,3)+' ml/h</strong></div>'+
 '<div class="tile"><span>mg/h</span><strong>'+infFmt(mgH,4)+'</strong></div>'+
 '<div class="tile"><span>mg/kg/h</span><strong>'+infFmt(mgKgH,5)+'</strong></div>'+
 '<div class="tile"><span>µg/kg/h</span><strong>'+infFmt(ugKgH,3)+'</strong></div>'+
 '<div class="tile"><span>µg/kg/min</span><strong>'+infFmt(ugKgMin,4)+'</strong></div></div>';
}
const choose=infEl('infDrug');
infusionDrugs.forEach((d,i)=>choose.appendChild(new Option(d.name,String(i))));
choose.addEventListener('change',infCalculate);
infEl('infRate').addEventListener('input',()=>{if(infEl('infRate').value.trim())infEl('infDose').value='';infCalculate()});
infEl('infDose').addEventListener('input',()=>{if(infEl('infDose').value.trim())infEl('infRate').value='';infCalculate()});
infEl('weight').addEventListener('input',infCalculate);
infEl('infClear').addEventListener('click',()=>{infEl('infRate').value='';infEl('infDose').value='';infEl('infDrug').value='';infCalculate()});
