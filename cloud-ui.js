'use strict';
const CloudFlow=(()=>{
 let cfg=null,client=null,active=false,timer=null,status='Cloud není připojený.',conflict=false,busy=false;
 const readConfig=()=>new Promise((resolve,reject)=>{let r=db.transaction('storage').objectStore('storage').get('cloud4.1');r.onsuccess=()=>resolve(r.result||null);r.onerror=()=>reject(r.error)});
 const writeConfig=value=>new Promise((resolve,reject)=>{let tx=db.transaction('storage','readwrite');if(value)tx.objectStore('storage').put(value,'cloud4.1');else tx.objectStore('storage').delete('cloud4.1');tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error)});
 function show(message,bad=false){status=message;let top=$('#cloud-top-status');if(top){top.hidden=!active;top.textContent=conflict?'Cloud: konflikt':bad?'Cloud: chyba':message.startsWith('Synchronizováno')?'Cloud: uloženo':'Cloud: připojen';}let el=$('#cloud-message');if(el){el.textContent=status;el.classList.toggle('accent',!bad&&active)}let b=$('#cloud-conflict');if(b)b.hidden=!conflict;let badge=$('#cloud-badge');if(badge)badge.textContent=active?(conflict?'Konflikt dat':'Cloud připojen'):'Bez cloudu'}
 function panel(){return '<section class="panel section"><div class="row"><h2>Cloud a widget</h2><span id="cloud-badge" class="pill '+(active?'done':'')+'">'+(active?'Cloud připojen':'Bez cloudu')+'</span></div><p id="cloud-message" class="small muted">'+esc(status)+'</p><p class="small muted">Soukromá synchronizace mezi zařízeními. Widget stahuje pouze svůj přehled po přihlášení. GitHub osobní data neobsahuje.</p>'+(active?action('cloud-sync','Synchronizovat nyní','primary')+action('cloud-disconnect','Odpojit od cloudu','ghost') : action('cloud-connect','Připojit Supabase','primary'))+'<div id="cloud-conflict" class="info warning" '+(conflict?'':'hidden')+'><p>Lokální a cloudová data se liší. Automatické přepisování je pozastaveno. Nejprve exportuj lokální zálohu.</p><div class="actions">'+action('cloud-use-local','Použít lokální data','compact-btn ghost')+action('cloud-use-remote','Použít cloudová data','compact-btn ghost')+'</div></div></section>'}
 function connectForm(){
 showModal('Připojit soukromý cloud','<form id="cloud-form" class="fields"><p class="muted small">Nejdříve vytvoř vlastní Supabase projekt, spusť SQL z balíčku a vytvoř uživatele. Použij pouze veřejný Publishable key, nikdy secret/service role key. Heslo se neukládá.</p><label>Project URL<input name="url" type="url" required placeholder="https://...supabase.co" value="'+esc(cfg?.url||'')+'"></label><label>Publishable / anon key<input name="key" type="password" required autocomplete="off" placeholder="sb_publishable_..." value="'+esc(cfg?.key||'')+'"></label><label>E-mail<input name="email" type="email" required autocomplete="username"></label><label>Heslo<input name="password" type="password" required autocomplete="current-password"></label><label class="check-row"><input type="checkbox" required name="consent">Chci uložit své tréninky a denní záznamy do vlastního soukromého projektu.</label><button class="primary" type="submit">Přihlásit a připojit</button></form>')
 }
 async function connect(v){
   const config=PBCloud.config(v.url,v.key),candidate={...config,baseHash:null,baseRevision:null,session:null};
   // Don't replace local configuration until authentication succeeds.
   const temp=new PBCloud.Client(candidate,async()=>{});
   await temp.signIn(v.email,v.password);
   if(cfg?.url===candidate.url&&cfg?.session?.uid===candidate.session.uid){candidate.baseHash=cfg.baseHash||null;candidate.baseRevision=cfg.baseRevision??null;}
   cfg=candidate;client=new PBCloud.Client(cfg,writeConfig);await writeConfig(cfg);active=true;conflict=false;
   modal.close();render();await sync();
 }
 async function init(){try{cfg=await readConfig();if(cfg?.session){client=new PBCloud.Client(cfg,writeConfig);active=true;show('Připojeno — čekám na synchronizaci.');if(!d||screen==='settings')render();request(300)}}catch(err){show('Připojení nepodařilo načíst: '+err.message,true)}}
 function request(delay=600){if(!active||conflict)return;clearTimeout(timer);timer=setTimeout(()=>sync(),delay)}
 async function sync(force=null){
   if(!active||busy||(!force&&conflict))return;
   if(modal.open){request(1500);return}
   busy=true;show('Synchronizuji…');let repeat=false;
   try{
     await saveQueue.catch(()=>{});
     const local=d?C.clone(d):null,localHash=local?await PBCloud.digest(local):null;
     const meta=await client.readMeta();
     const unchanged=meta&&cfg.baseHash!=null&&cfg.baseRevision===meta.revision&&local!=null&&force!=='pull';
     const remote=unchanged?meta:meta?await client.read():null;
     const remoteHash=unchanged?cfg.baseHash:remote?await PBCloud.digest(remote.data):null;
     let decision=force||PBCloud.decide(localHash,remoteHash,cfg.baseHash,!!remote);
     if(decision==='conflict'){conflict=true;show('Data se liší na obou stranách. Vyber, kterou verzi zachovat v Nastavení.',true);return}
     if(decision==='pull'){
       if(!remote){throw Error('Cloud zatím neobsahuje tracker.')}
       if(modal.open||(d?await PBCloud.digest(d):null)!==localHash){repeat=true;return}
       const loaded=C.normalize(C.clone(remote.data));await persist(loaded,true);d=loaded;cfg.baseHash=remoteHash;cfg.baseRevision=remote.revision;
       initSelection();render();
     }else if(decision==='push'){
       if(!local)throw Error('Na zařízení nejsou data k odeslání.');
       cfg.baseRevision=await client.write(local,Recovery.widgetSnapshot(local,C),remote?.revision??null);cfg.baseHash=localHash;
       if(d&&await PBCloud.digest(d)!==localHash)repeat=true;
     }else if(decision==='equal'){cfg.baseHash=localHash;cfg.baseRevision=remote?.revision??null}
     else if(decision==='empty'){show('Cloud je prázdný – naimportuj svůj JSON.');return}
     await writeConfig(cfg);conflict=false;show('Synchronizováno · '+new Date().toLocaleTimeString('cs-CZ',{hour:'2-digit',minute:'2-digit'}));
   }catch(err){show('Cloud: '+err.message+'. Lokální data zůstala zachována.',true)}
   finally{busy=false;if(repeat)request(400)}
 }
 async function resolve(force){if(!active||busy)return;if(!confirm(force==='push'?'Nahradit cloudovou verzi lokálními daty? Změny na jiném zařízení mohou být ztraceny.':'Nahradit lokální tracker cloudovou verzí? Doporučujeme předem exportovat zálohu.'))return;conflict=false;await sync(force)}
 async function disconnect(){if(!confirm('Odpojit cloud na tomto zařízení? Lokální data zůstanou.'))return;if(busy){toast('Počkej na konec synchronizace.');return}clearTimeout(timer);await client?.signOut();cfg=null;client=null;active=false;conflict=false;await writeConfig(null);show('Cloud není připojený.');render();}
 return {init,panel,connectForm,connect,request,sync,resolve,disconnect,isActive:()=>active};
})();
window.addEventListener('focus',()=>CloudFlow.request(300));
document.addEventListener('visibilitychange',()=>{if(!document.hidden)CloudFlow.request(300)});
setInterval(()=>{if(!document.hidden)CloudFlow.request(0)},90000);
