'use strict';
// Daily check-ins are separate from a scheduled workout and never imply completion.
const Recovery = (() => {
  const localDate = (t=new Date()) => [t.getFullYear(),String(t.getMonth()+1).padStart(2,'0'),String(t.getDate()).padStart(2,'0')].join('-');
  const validDate = s => /^\d{4}-\d{2}-\d{2}$/.test(s)&&Number.isFinite(Date.parse(s+'T12:00:00Z'));
  const all = data => data?.app4?.dailyMetrics || {};
  const get = (data,date) => all(data)[date] || {};
  function value(raw,min,max,label) {
    if(raw==null||String(raw).trim()==='')return null;
    const n=Number(String(raw).replace(',','.'));
    if(!Number.isFinite(n)||n<min||n>max)throw new Error(label+': zadej hodnotu '+min+' až '+max+'.');
    return n;
  }
  function save(data,date,partial){
    if(!data||!validDate(date))throw new Error('Zadej platné datum.');
    data.app4??={};
    data.app4.dailyMetrics??={};
    const current=data.app4.dailyMetrics[date]||{};
    const next={...current,...partial,updatedAt:new Date().toISOString()};
    data.app4.dailyMetrics[date]=next;
    data.app4.modifiedAt=next.updatedAt;
    return next;
  }
  const average = arr => arr.length?arr.reduce((s,n)=>s+n,0)/arr.length:null;
  function series(data) {
    return Object.entries(all(data)).filter(([date])=>validDate(date)).sort((a,b)=>a[0].localeCompare(b[0])).map(([date,x])=>({date,...x}));
  }
  const daysBack=(date,n)=>{const t=new Date(date+'T12:00:00Z');t.setUTCDate(t.getUTCDate()-n);return t.toISOString().slice(0,10)};
  function rolling(data,date,field='weightKg',period=7) {
    const start=daysBack(date,period-1);
    const entries=series(data).filter(x=>x.date>=start&&x.date<=date&&typeof x[field]==='number'&&Number.isFinite(x[field]));
    return {value:average(entries.map(x=>x[field])),count:entries.length};
  }
  const labelFor = x => ({back:'Záda + biceps',bs:'Bench + ramena',bv:'Prsa + triceps',sq_strength:'Dřep – síla',sq_volume:'Dřep – objem',dl_strength:'Deadlift – síla',dl_volume:'Deadlift – objem',rest:'Volno / mobilita'}[x.sessionType] || (x.phase==='recovery'?'Volno / mobilita':x.title));
  function widgetSnapshot(data,core) {
    const dates={};
    for(const w of data.weeks)for(const x of w.days){
      const logged=core.actualSets(x).length; const recovery=x.phase==='recovery';
      dates[x.date]={program:labelFor(x),week:w.week,recovery,logged,finished:Boolean(x.actual.app4FinishedAt)};
    }
    const weights={};
    for(const x of series(data))if(typeof x.weightKg==='number')weights[x.date]=x.weightKg;
    return {schema:1,dates,weights,generatedAt:new Date().toISOString()};
  }
  return {localDate,validDate,all,get,value,save,series,rolling,widgetSnapshot,daysBack,labelFor};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=Recovery;
