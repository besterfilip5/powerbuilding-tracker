(function(root){
  'use strict';
  const datePattern=/^\d{4}-\d{2}-\d{2}$/;
  const number=v=>typeof v==='number'&&Number.isFinite(v);
  const clone=v=>JSON.parse(JSON.stringify(v));
  const allDays=d=>d.weeks.flatMap(w=>w.days);
  const dayById=(d,id)=>allDays(d).find(x=>x.dayId===id);
  const nameOf=(d,id)=>d.exerciseCatalog.find(x=>x.exerciseId===id)?.name||id;
  const completed=s=>s.status==='completed' && Number.isInteger(s.reps)&&s.reps>0 && (
    (s.weight?.kind==='external'&&(number(s.weight.kg)||(number(s.weight.minKg)&&number(s.weight.maxKg))))||
    (s.weight?.kind==='bodyweight'&&number(s.weight.addedKg))
  );
  const actualSets=day=>day.actual.sets.filter(completed);
  const rangeText=r=>r==null?'—':typeof r==='number'?String(r):r.min===r.max?String(r.min):r.min+'–'+r.max;
  const weightText=w=>w==null?'—':w.kind==='bodyweight'?(w.addedKg===0?'BW':'BW '+(w.addedKg>0?'+':'−')+' '+Math.abs(w.addedKg)):number(w.kg)?String(w.kg):number(w.minKg)&&number(w.maxKg)?w.minKg+'–'+w.maxKg:'—';
  const tonnage=(d,day)=>{
    const main=d.evaluationRules?.tonnage?.sessionMainExercises?.[day.sessionType]||[];
    const sets=actualSets(day);
    if(!sets.length&&!['logged','recovery_reported','partial_activity'].includes(day.actual.status))return null;
    return sets.filter(s=>main.includes(s.exerciseId)&&s.role!=='warmup'&&s.weight.kind==='external'&&number(s.weight.kg)).reduce((acc,s)=>acc+s.weight.kg*s.reps,0);
  };
  const summaries=d=>{const days=allDays(d),logged=days.filter(x=>actualSets(x).length>0);return {loggedSessions:logged.length,completeSetCount:logged.reduce((n,x)=>n+actualSets(x).length,0),mainLiftTonnageKg:logged.reduce((n,x)=>n+(tonnage(d,x)||0),0)}};
  const normalize=d=>{
    if(!d||typeof d!=='object'||!Array.isArray(d.weeks)||!Array.isArray(d.exerciseCatalog)||!d.weeks.length||typeof d.evaluationRules!=='object')throw Error('Soubor neobsahuje podporovanou strukturu POWERBUILDING TRACKER.');
    let dayIds=new Set(),setIds=new Set(),actIds=new Set(),exIds=new Set(d.exerciseCatalog.map(x=>x.exerciseId));
    for(const w of d.weeks){
      if(!Array.isArray(w.days)||!Number.isInteger(w.week))throw Error('Neplatný týden.');
      for(const day of w.days){
        if(!datePattern.test(day.date)||typeof day.dayId!=='string'||dayIds.has(day.dayId)||!Array.isArray(day.plan?.sets)||!Array.isArray(day.actual?.sets))throw Error('Neplatný nebo duplicitní tréninkový den.');
        dayIds.add(day.dayId);let local=new Set();
        for(const s of day.plan.sets){if(typeof s.setId!=='string'||setIds.has(s.setId)||!exIds.has(s.exerciseId))throw Error('Neplatná nebo duplicitní plánovaná série.');setIds.add(s.setId);local.add(s.setId);}
        for(const s of day.actual.sets){if(typeof s.actualSetId!=='string'||actIds.has(s.actualSetId)||!exIds.has(s.exerciseId)||s.plannedSetId!=null&&!local.has(s.plannedSetId))throw Error('Neplatný skutečný set nebo odkaz na plán.');actIds.add(s.actualSetId);}
        day.plan.mobility??=[];day.plan.warmup??=[];day.actual.mobility??=[];day.actual.reportedPartialExercises??=[];day.actual.unconfirmedEntries??=[];day.actual.activities??=[];day.actual.skippedExercises??=[];
        syncDay(d,day);
      }
    }
    d.personalRecords??={current:[],previous:[]};d.evaluationHistory??=[];d.nextSessionRecommendations??=[];d.preBlockReferenceSessions??=[];d.stats={...d.stats,...summaries(d)};return d;
  };
  function syncDay(d,day){
    let sets=actualSets(day);
    const links=new Set(sets.map(s=>s.plannedSetId));
    day.plan.sets.forEach(p=>p.completionStatus=links.has(p.setId)?'completed':'not_logged');
    day.actual.completeSetCount=sets.length;
    if(sets.length)day.actual.status='logged';
    else if(day.actual.status==='logged')day.actual.status='no_record';
    day.actual.mainLiftTonnageKg=tonnage(d,day);
  }
  function parseRange(text,min,max,integer=false){
    const t=String(text??'').trim().replace(/,/g,'.');if(!t)return null;
    const m=t.match(/^(\d+(?:\.\d+)?)(?:\s*[-–]\s*(\d+(?:\.\d+)?))?$/);
    if(!m)throw Error('Použij číslo nebo rozsah, např. 8–8,5.');
    const a=Number(m[1]),b=m[2]?Number(m[2]):a;
    if(a<min||b>max||b<a||(integer&&(!Number.isInteger(a)||!Number.isInteger(b))))throw Error('Hodnota musí být mezi '+min+' a '+max+'.');
    return {min:a,max:b};
  }
  function comparison(d,day){
    const prev=allDays(d).filter(x=>x.date<day.date&&x.sessionType===day.sessionType&&x.phase===day.phase&&actualSets(x).length).sort((a,b)=>b.date.localeCompare(a.date))[0];
    const currentSets=actualSets(day); const rows=[];
    if(prev)for(const s of currentSets){
      const base=actualSets(prev).find(x=>x.exerciseId===s.exerciseId&&x.role===s.role&&x.setNumber===s.setNumber&&x.weight.kind===s.weight.kind);
      if(!base)continue;
      let delta=null;
      if(s.weight.kind==='external'&&number(s.weight.kg)&&number(base.weight.kg))delta=s.weight.kg-base.weight.kg;
      if(s.weight.kind==='bodyweight'&&number(s.weight.addedKg)&&number(base.weight.addedKg))delta=s.weight.addedKg-base.weight.addedKg;
      rows.push({s,base,delta,repDelta:s.reps-base.reps});
    }
    return {prev,rows,delta:prev&&tonnage(d,day)!=null&&tonnage(d,prev)!=null?tonnage(d,day)-tonnage(d,prev):null};
  }
  function guidance(d,day){
    const sets=actualSets(day),main=d.evaluationRules?.tonnage?.sessionMainExercises?.[day.sessionType]||[];
    const m=sets.filter(s=>main.includes(s.exerciseId)&&s.weight.kind==='external'&&number(s.weight.kg)&&s.rpe);
    if(!m.length)return [];
    return m.map(s=>{
      const plan=day.plan.sets.find(p=>p.setId===s.plannedSetId);
      const cap=plan?.targetRpe?.max??8.5;
      const goal=plan?.targetReps?.max;
      let msg='Ponechat zátěž a ověřit techniku a regeneraci.';
      if(s.rpe.max>=9.5)msg='Nepřidávat; zvaž snížení zátěže nebo počtu sérií.';
      else if(s.rpe.max>=9||s.rpe.max>cap)msg='Nepřidávat; zvaž ponechání nebo mírné snížení.';
      else if(goal!=null&&s.reps<goal)msg='Stejná váha, nejdříve postup k '+goal+' op. při cílovém RPE.';
      else if(goal!=null&&s.reps>=goal&&s.rpe.max<=8.5)msg='Cíl opakování splněn. Malý nárůst zátěže zvaž až při čisté technice a dobré regeneraci.';
      if(day.sessionType==='bs'&&s.exerciseId==='bench'&&s.weight.kg===129&&m.filter(x=>x.exerciseId==='bench'&&x.weight.kg===129&&x.reps>=3&&x.rpe.max<=8.5).length<2&&s.rpe.max<=8.5)msg='Nejdříve 2×3 se 129 kg při cílovém RPE; zatím nenavyšovat.';
      return {s,msg};
    });
  }
  const estimate=(kg,reps,rpe)=>kg*(1+(reps+(rpe==null?0:Math.max(0,10-rpe)))/30);
  function freshActual(){return {status:'no_record',sets:[],reportedPartialExercises:[],unconfirmedEntries:[],mobility:[],activities:[],skippedExercises:[],bodyWeightKg:null,sleepMinutes:null,energyOutOf10:null,feelingOutOf10:null,notes:null,mainLiftTonnageKg:null,completeSetCount:0}}
  const shiftDate=(d,n)=>{let t=new Date(d+'T12:00:00Z');t.setUTCDate(t.getUTCDate()+n);return t.toISOString().slice(0,10)};
  function appendWeek(d,sourceWeek){
    const latest=d.weeks[d.weeks.length-1],copy=clone(sourceWeek),start=shiftDate(latest.endDate,1);
    copy.week=latest.week+1;copy.startDate=start;copy.endDate=shiftDate(start,6);
    copy.scheduleStatus='provisional_user_copy';
    copy.days.forEach((day,i)=>{
      const date=shiftDate(start,i);day.dayId=day.date=date;day.actual=freshActual();day.plan.status='provisional';
      const map=new Map();day.plan.sets.forEach((p,j)=>map.set(p.setId,date+':copy:'+j));
      day.plan.sets.forEach(p=>{p.setId=map.get(p.setId);p.alternativeTo=map.get(p.alternativeTo)||p.alternativeTo;p.completionStatus='not_logged';p.prescriptionStatus='copied_template';p.targetWeight=p.targetWeight?.kind==='bodyweight'?p.targetWeight:null;});
    });
    d.weeks.push(copy);d.program??={};d.program.endDate=copy.endDate;d.program.weekCount=d.weeks.length;return copy;
  }
  const api={allDays,dayById,nameOf,completed,actualSets,rangeText,weightText,tonnage,summaries,normalize,syncDay,parseRange,comparison,guidance,estimate,freshActual,appendWeek,clone,number};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.PB=api;
})(typeof globalThis!=='undefined'?globalThis:this);
