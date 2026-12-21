'use strict';
// Small dependency-free Supabase REST client. Only user auth + publishable key.
// Never embed or accept a service-role / secret key.
const PBCloud = (() => {
  const stable = value => {
    if(value===null||typeof value!=='object')return JSON.stringify(value);
    if(Array.isArray(value))return '['+value.map(stable).join(',')+']';
    return '{'+Object.keys(value).sort().filter(k=>value[k]!==undefined).map(k=>JSON.stringify(k)+':'+stable(value[k])).join(',')+'}';
  };
  async function digest(value) {
    const buf=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(stable(value)));
    return Array.from(new Uint8Array(buf),n=>n.toString(16).padStart(2,'0')).join('');
  }
  function config(url,key) {
    const u=new URL(String(url).trim());
    if(u.protocol!=='https:'||!u.hostname.endsWith('.supabase.co')||u.pathname!=='/'||u.search||u.hash||u.port||u.username||u.password)throw Error('Zadej HTTPS Project URL z Supabase bez cesty.');
    const k=String(key).trim();
    if(k.startsWith('sb_secret_'))throw Error('Secret key do aplikace nepatří.');
    if(!k.startsWith('sb_publishable_')){
      try {const raw=k.split('.')[1];const payload=JSON.parse(atob(raw.replace(/-/g,'+').replace(/_/g,'/').padEnd(Math.ceil(raw.length/4)*4,'=')));if(payload.role!=='anon')throw Error('role');}
      catch{throw Error('Použij pouze Publishable key nebo starší anon key.');}
    }
    return {url:u.origin,key:k};
  }
  class Client {
    constructor(settings,saveSession=async()=>{}, fetcher=globalThis.fetch.bind(globalThis)){this.settings=settings;this.saveSession=saveSession;this.fetcher=(...args)=>fetcher(...args);this.refreshing=null;}
    async req(path,{method='GET',body,token,prefer}={}){
      const headers={apikey:this.settings.key,Accept:'application/json'};
      if(body!==undefined)headers['Content-Type']='application/json';
      if(token)headers.Authorization='Bearer '+token;
      if(prefer)headers.Prefer=prefer;
      const response=await this.fetcher(this.settings.url+path,{method,headers,body:body===undefined?undefined:JSON.stringify(body),cache:'no-store'});
      const text=await response.text();let payload=null;
      if(text)try{payload=JSON.parse(text)}catch{payload={message:'Neočekávaná odpověď serveru.'}}
      if(!response.ok){const e=new Error(payload?.message||payload?.msg||payload?.error_description||payload?.error||('HTTP '+response.status));e.status=response.status;e.code=payload?.code;throw e;}return payload;
    }
    async accept(session){
      if(!session?.access_token||!session?.refresh_token)throw Error('Přihlášení neposkytlo platnou relaci.');
      const uid=session.user?.id||this.settings.session?.uid;
      if(!uid)throw Error('Chybí ID přihlášeného uživatele.');
      this.settings.session={uid,access_token:session.access_token,refresh_token:session.refresh_token,expires_at:session.expires_at||Math.floor(Date.now()/1000)+(session.expires_in||3600)};
      await this.saveSession(this.settings);
      return this.settings.session;
    }
    async signIn(email,password){const s=await this.req('/auth/v1/token?grant_type=password',{method:'POST',body:{email,password}});return this.accept(s);}
    async token(force=false){
      const s=this.settings.session;if(!s)throw Error('Přihlas se do cloudu.');
      if(!force&&s.expires_at>Date.now()/1000+60)return s.access_token;
      if(!this.refreshing){this.refreshing=this.req('/auth/v1/token?grant_type=refresh_token',{method:'POST',body:{refresh_token:s.refresh_token}}).then(x=>this.accept(x)).finally(()=>this.refreshing=null)}
      return (await this.refreshing).access_token;
    }
    async query(path,options={}){
      let token=await this.token();try{return await this.req(path,{...options,token})}catch(err){if(err.status!==401)throw err;token=await this.token(true);return this.req(path,{...options,token})}
    }
    async readMeta(){
      const uid=encodeURIComponent(this.settings.session.uid);
      const rows=await this.query('/rest/v1/pb_tracker_state?owner_id=eq.'+uid+'&select=revision,updated_at');
      return rows?.[0]||null;
    }
    async read(){
      const uid=encodeURIComponent(this.settings.session.uid);
      const rows=await this.query('/rest/v1/pb_tracker_state?owner_id=eq.'+uid+'&select=revision,data,updated_at');
      return rows?.[0]||null;
    }
    async write(data,widget,revision){
      const owner_id=this.settings.session.uid,newRevision=(revision??0)+1;
      const body={data,widget,revision:newRevision,updated_at:new Date().toISOString()};
      const opt={body,prefer:'return=representation'};
      let rows;
      if(revision==null){try{rows=await this.query('/rest/v1/pb_tracker_state?select=revision',{...opt,method:'POST',body:{...body,owner_id}})}catch(e){if(e.status===409)throw Error('Cloud se mezitím změnil. Zkus synchronizaci znovu.');throw e}}
      else rows=await this.query('/rest/v1/pb_tracker_state?owner_id=eq.'+encodeURIComponent(owner_id)+'&revision=eq.'+revision+'&select=revision',{...opt,method:'PATCH'});
      if(rows?.length!==1||rows[0].revision!==newRevision)throw Error('Cloud se mezitím změnil. Zkus synchronizaci znovu.');
      return newRevision;
    }
    async signOut(){try{const token=await this.token();await this.req('/auth/v1/logout?scope=local',{method:'POST',token});}catch{}this.settings.session=null;}
  }
  // Returns an explicit conflict when both devices have divergent changes.
  function decide(localHash,remoteHash,baseHash,remoteExists){
    if(localHash==null)return remoteExists?'pull':'empty';
    if(!remoteExists)return baseHash==null?'push':'conflict';
    if(localHash===remoteHash)return 'equal';
    if(baseHash==null)return 'conflict';
    if(remoteHash===baseHash)return 'push';
    if(localHash===baseHash)return 'pull';
    return 'conflict';
  }
  return {stable,digest,config,Client,decide};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=PBCloud;
