'use strict';
// These helpers are called by app.js after its state has initialized.
let recoveryDate=Recovery.localDate(), timerDeadline=0,timerRemaining=180,timerPreset=180,timerRunning=false,timerDone=false;
function dailyQuick(){
  const date=Recovery.localDate(),v=Recovery.get(d,date);
  return '<section class="panel section daily-quick"><div class="row"><div><h2>Ranní hmotnost</h2><p class="muted small">'+esc(fmtDate(date))+' · '+(v.weightKg!=null?'Dnes zapsáno':'Dnes ještě nezapsáno')+'</p></div><strong class="accent num">'+(v.weightKg!=null?fmt(v.weightKg)+' kg':'Zvaž se')+'</strong></div><form id="quick-weight-form" class="quick-weight"><label><span class="sr-only">Ranní hmotnost v kg</span><input name="weight" inputmode="decimal" value="'+esc(v.weightKg??'')+'" placeholder="kg" required></label><button class="primary" type="submit">Uložit</button></form><div class="row"><span class="muted small">Spánek, únava, energie a další údaje</span>'+action('nav','Denní monitoring','compact-btn ghost','data-screen="recovery"')+'</div></section>';
}
function recoveryView(){
  const date=recoveryDate,v=Recovery.get(d,date), avg=Recovery.rolling(d,date),fat=Recovery.rolling(d,date,'fatigue'),sleep=Recovery.rolling(d,date,'sleepHours'),weights=Recovery.series(d).filter(x=>typeof x.weightKg==='number');
  const field=(name,label,min,max,val,step='1')=>'<label>'+label+'<input type="number" name="'+name+'" min="'+min+'" max="'+max+'" step="'+step+'" value="'+esc(val??'')+'" placeholder="—"></label>';
  return '<div class="stack">'+heading('Body & Recovery','Denní monitoring nezávislý na tréninku')+'<section class="panel section"><div class="row"><h2>Denní záznam</h2><button class="compact-btn ghost" data-action="recovery-today" type="button">Dnes</button></div><form id="recovery-form" class="fields"><label>Datum<input type="date" name="date" id="recovery-date" value="'+esc(date)+'" max="'+Recovery.localDate()+'"></label><div class="field-grid">'+field('weightKg','Ranní hmotnost (kg)',1,500,v.weightKg,'.01')+field('sleepHours','Spánek (hodiny)',0,24,v.sleepHours,'.1')+field('fatigue','Celková únava / 10',1,10,v.fatigue)+field('energy','Energie / 10',1,10,v.energy)+field('soreness','Svalová bolest / 10',1,10,v.soreness)+field('stress','Stres / 10',1,10,v.stress)+'</div><p class="muted small">Únava, bolest a stres: 10 znamená nejvyšší intenzitu. Energie: 10 znamená nejvyšší energii. Prázdné pole zůstane bez záznamu.</p><label>Poznámky<textarea name="notes" placeholder="Regenerace, průběh dne…">'+esc(v.notes??'')+'</textarea></label><button class="primary" type="submit">Uložit denní záznam</button></form></section><div class="metrics">'+metric('Váha ve vybraný den',fmt(v.weightKg),'kg')+metric('Průměr váhy (7 dní)',fmt(avg.value),'kg')+metric('Průměr únavy (7 dní)',fmt(fat.value),'/10')+metric('Průměr spánku (7 dní)',fmt(sleep.value),'h')+'</div><section class="panel section"><h2>Vývoj ranní hmotnosti</h2><canvas id="weight-chart" class="chart" role="img" aria-label="Graf ranní hmotnosti a sedmidenního průměru"></canvas><div class="chart-legend small"><span><i class="legend-dot green"></i> Hmotnost</span><span><i class="legend-dot grey"></i> Průměr 7 dní</span></div><p class="small muted">Průměr z dostupných měření v posledních 7 kalendářních dnech. Chybějící údaje nejsou nuly. Staré tréninkové BW zůstává v tréninku, není automaticky považováno za ranní vážení.</p></section><section class="panel section"><h2>Únava a energie</h2><canvas id="recovery-chart" class="chart" role="img" aria-label="Graf subjektivní únavy a energie"></canvas><div class="chart-legend small"><span><i class="legend-dot green"></i> Energie</span><span><i class="legend-dot orange"></i> Únava</span></div><p class="small muted">Subjektivní hodnoty 1–10, nikoli lékařské měření připravenosti.</p></section><section class="panel section"><h2>Historie měření</h2>'+ (Recovery.series(d).length?'<div class="measure-list">'+Recovery.series(d).slice().reverse().map(x=>'<button class="measure-row" data-action="recovery-date" data-date="'+esc(x.date)+'"><strong>'+esc(fmtDate(x.date))+'</strong><span>'+fmt(x.weightKg)+' kg</span><span class="muted small">Únava '+fmt(x.fatigue)+' / 10</span><span>›</span></button>').join('')+'</div>':'<p class="muted small">Zatím nemáš ranní měření.</p>')+'</section></div>';
}
function drawRecoveryCharts(){
  const series=Recovery.series(d).slice(-60);
  drawLines('#weight-chart',series,[{field:'weightKg',color:'#c5f85a'},{fn:x=>Recovery.rolling(d,x.date).value,color:'#87a2a3'}],null);
  drawLines('#recovery-chart',series,[{field:'energy',color:'#c5f85a'},{field:'fatigue',color:'#efb176'}],[0,10]);
}
function drawLines(selector,series,lines,domain){
  const can=$(selector);if(!can)return;
  const r=can.getBoundingClientRect(),D=window.devicePixelRatio||1,W=r.width,H=r.height;if(W<1||H<1)return;can.width=Math.round(W*D);can.height=Math.round(H*D);
  const c=can.getContext('2d');c.scale(D,D);c.font='11px system-ui';c.fillStyle='#a0a9a0';
  const datasets=lines.map(l=>({...l,points:series.map(x=>({date:x.date,v:l.fn?l.fn(x):x[l.field]})).filter(x=>typeof x.v==='number'&&Number.isFinite(x.v))}));
  const values=datasets.flatMap(x=>x.points.map(y=>y.v));if(!values.length){c.fillText('Zatím žádné záznamy.',12,28);return}
  let lo=domain?.[0]??Math.floor(Math.min(...values)-.5),hi=domain?.[1]??Math.ceil(Math.max(...values)+.5);if(hi<=lo)hi=lo+1;
  const start=Date.parse(series[0].date+'T12:00:00Z'),end=Date.parse(series.at(-1).date+'T12:00:00Z'),L=38,R=14,T=16,B=26;
  const xx=date=>start===end?(L+W-R)/2:L+(Date.parse(date+'T12:00:00Z')-start)/(end-start)*(W-L-R);
  const yy=v=>H-B-(v-lo)/(hi-lo)*(H-T-B);
  for(let i=0;i<5;i++){let v=lo+(hi-lo)*i/4,y=yy(v);c.strokeStyle='#384138';c.beginPath();c.moveTo(L,y);c.lineTo(W-R,y);c.stroke();c.fillStyle='#a0a9a0';c.textAlign='left';c.fillText(fmt(v),1,y+4)}
  for(const s of datasets){c.strokeStyle=s.color;c.lineWidth=2;c.fillStyle=s.color;c.beginPath();s.points.forEach((p,i)=>{const x=xx(p.date),y=yy(p.v);i?c.lineTo(x,y):c.moveTo(x,y)});c.stroke();for(const p of s.points){c.beginPath();c.arc(xx(p.date),yy(p.v),3,0,Math.PI*2);c.fill()}}
  c.fillStyle='#a0a9a0';c.textAlign='left';c.fillText(series[0].date.slice(8)+'.'+series[0].date.slice(5,7)+'.',L,H-8);c.textAlign='right';c.fillText(series.at(-1).date.slice(8)+'.'+series.at(-1).date.slice(5,7)+'.',W-R,H-8)
}
async function recordRecovery(date,partial){
  Recovery.save(d,date,partial);
  await persist(d);
  render();toast('Denní záznam uložen.');
}
function timerPanel(){return '<section class="panel timer-panel"><div class="row"><div><h3>Pauza mezi sériemi</h3><span class="muted small" id="timer-hint">Časovač běží při otevřené aplikaci</span></div><strong class="timer-digits num" id="timer-display">03:00</strong></div><div class="timer-presets">'+[60,90,120,180,240,300].map(n=>action('timer-preset',String(n/60).replace('.',',')+' min','compact-btn ghost','data-seconds="'+n+'"')).join('')+'</div><div class="actions">'+action('timer-toggle',timerRunning?'Pozastavit':'Spustit','primary','id="timer-toggle"')+action('timer-reset','Reset','ghost')+'</div></section>'}
function updateTimer(){if(timerRunning){timerRemaining=Math.max(0,Math.ceil((timerDeadline-Date.now())/1000));if(timerRemaining===0){timerRunning=false;timerDone=true;toast('Pauza skončila.');}}
 const el=$('#timer-display');if(el)el.textContent=String(Math.floor(timerRemaining/60)).padStart(2,'0')+':'+String(timerRemaining%60).padStart(2,'0');
 const btn=$('#timer-toggle');if(btn)btn.textContent=timerRunning?'Pozastavit':timerDone?'Spustit znovu':'Spustit';
 const hint=$('#timer-hint');if(hint)hint.textContent=timerDone?'Pauza skončila':timerRunning?'Pauza běží':'Časovač připraven';
}
setInterval(updateTimer,500);
function timerAction(a,seconds){
 if(a==='timer-preset'){timerPreset=seconds;timerRemaining=seconds;timerRunning=false;timerDone=false}
 if(a==='timer-reset'){timerRemaining=timerPreset;timerRunning=false;timerDone=false}
 if(a==='timer-toggle'){if(timerRunning){timerRemaining=Math.max(0,Math.ceil((timerDeadline-Date.now())/1000));timerRunning=false;}else{if(!timerRemaining)timerRemaining=timerPreset;timerDeadline=Date.now()+timerRemaining*1000;timerRunning=true;timerDone=false}}
 updateTimer();
}
