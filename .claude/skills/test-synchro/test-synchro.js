// Tests de la synchro Sèche : appareils simulés, faux GitHub. Voir SKILL.md.
const path=require('path'),fs=require('fs'),vm=require('vm'),assert=require('assert');
const src=fs.readFileSync(process.argv[2]||path.join(__dirname,'../../../seche/index.html'),'utf8').match(/<script>([\s\S]*)<\/script>/)[1];
const res=(status,j,t)=>({status,ok:status>=200&&status<300,json:async()=>j,text:async()=>t});
function hub(){const h={text:null,rev:0,puts:0,gets:0,conflicts:0,big:false,hook:null};
 h.fetch=async(u,o)=>{ if(o.method==='PUT'){const b=JSON.parse(o.body);if(h.hook)await h.hook();
   if(h.conflicts>0){h.conflicts--;return res(409)}
   if((h.text!==null&&b.sha!=='s'+h.rev)||(h.text===null&&b.sha))return res(409);
   h.text=Buffer.from(b.content,'base64').toString();h.rev++;h.puts++;return res(200,{content:{sha:'s'+h.rev}})}
  h.gets++;if(h.text===null)return res(404);
  if(/raw/.test(o.headers.Accept))return res(200,null,h.text);
  return res(200,{type:'file',sha:'s'+h.rev,size:Buffer.byteLength(h.text),encoding:h.big?'none':'base64',content:h.big?'':Buffer.from(h.text).toString('base64')})};
 h.data=()=>JSON.parse(h.text);return h}
function dev(h,init){const els={},ls={'seche-gh':JSON.stringify({repo:'a/b',path:'data.json',token:'x'})};if(init)ls['seche-v1']=JSON.stringify(init);
 const clock={t:null};const el=()=>({value:'',style:{},classList:{toggle(){}},close(){},showModal(){},set innerHTML(v){this.h=v},get innerHTML(){return this.h||''}});
 class D extends Date{constructor(...a){a.length?super(...a):super(clock.t??Date.now())}static now(){return clock.t??Date.now()}}
 const c={console,Date:D,TextEncoder,TextDecoder,btoa,atob,TypeError,navigator:{onLine:true},alert(){},fetch:(...a)=>h.fetch(...a),
  setTimeout:(f,ms)=>setTimeout(f,Math.min(ms,5)),clearTimeout,localStorage:{getItem:k=>ls[k]??null,setItem:(k,v)=>ls[k]=v,removeItem:k=>delete ls[k]},
  document:{getElementById:i=>els[i]??=el(),querySelectorAll:()=>[],addEventListener(){}},window:{addEventListener(){}}};
 vm.createContext(c);vm.runInContext(src,c);
 return {els,clock,run:x=>vm.runInContext(x,c),set:(i,v)=>{(els[i]??=el()).value=v}}}
const idle=()=>new Promise(r=>setTimeout(r,120));
const goals=(d,p)=>{for(const[k,v]of Object.entries({prot:p,kcal:2000,gluc:200,lip:60}))d.set('s-'+k,v);d.run('saveGoals()')};
const T={
 async 'nouvel appareil garde les objectifs distants'(){const h=hub(),a=dev(h);await idle();goals(a,180);await idle();const b=dev(h);await idle();assert.equal(b.run('S.goals.prot'),180);assert.equal(h.data().goals.prot,180)},
 async 'objectif et pesee : le plus recent gagne'(){const h=hub(),a=dev(h),b=dev(h);await idle();goals(a,170);a.set('w-in','80');a.run('saveWeight()');await idle();b.run('syncNow()');await idle();goals(b,190);b.set('w-in','79');b.run('saveWeight()');await idle();a.run('syncNow()');await idle();
  for(const d of[a,b]){assert.equal(d.run('S.goals.prot'),190);assert.equal(d.run('S.weights[today()]'),79)}},
 async 'anciennes donnees sans date conservees'(){const h=hub();h.text=JSON.stringify({goals:{prot:175,kcal:2200,gluc:210,lip:70},weights:{'2026-12-01':81},days:{'2026-12-01':[{id:'r',moment:'midi',kcal:1}]},deleted:[]});h.rev=1;
  const a=dev(h,{goals:{prot:160,kcal:2100,gluc:220,lip:65},weights:{'2026-12-02':80},days:{'2026-12-01':[{id:'l',moment:'soir',kcal:2}]}});await idle();const d=h.data();assert.equal(d.goals.prot,175);assert.deepEqual(d.weights,{'2026-12-01':81,'2026-12-02':80});assert.equal(d.days['2026-12-01'].length,2);assert.equal(a.run('syncErr'),'')},
 async 'fichier illisible jamais ecrase'(){const h=hub();h.text='{"goals":<<<<';h.rev=1;const a=dev(h);await idle();assert.equal(h.puts,0);assert.match(a.run('syncErr'),/illisible/)},
 async 'fichier de plus de 1 Mo'(){const h=hub();h.big=true;h.text=JSON.stringify({weights:{'2026-01-01':90}});h.rev=1;const a=dev(h);await idle();assert.equal(a.run("S.weights['2026-01-01']"),90);assert.equal(h.data().weights['2026-01-01'],90)},
 async 'pas de commit sans changement'(){const h=hub(),a=dev(h);await idle();const n=h.puts;for(let i=0;i<3;i++){a.run('syncNow()');await idle()}assert.equal(n,1);assert.equal(h.puts,1)},
 async 'suppression propagee'(){const h=hub(),a=dev(h);await idle();a.run("S.days[cur]=[{id:'x1',moment:'midi'}];save()");await idle();const b=dev(h);await idle();assert.equal(b.run('S.days[cur].length'),1);a.run("delMeal('x1')");await idle();b.run('syncNow()');await idle();assert.equal(b.run('(S.days[cur]||[]).length'),0);const n=h.puts;a.run('syncNow()');await idle();assert.equal(h.puts,n)},
 async 'conflits : reessai puis erreur visible'(){let h=hub();h.conflicts=2;let a=dev(h);await idle();assert.equal(h.puts,1);assert.equal(a.run('syncErr'),'');h=hub();h.conflicts=99;a=dev(h);await idle();assert.match(a.run('syncErr'),/autre appareil/);assert.equal(a.els['syncdot'].style.color,'var(--lip)')},
 async 'modif pendant une synchro envoyee ensuite'(){const h=hub(),a=dev(h);await idle();h.hook=()=>{h.hook=null;a.run("S.days[cur].push({id:'late',moment:'soir'});syncNow()")};a.run("S.days[cur]=[{id:'one',moment:'midi'}];save()");await idle();assert.equal(Object.values(h.data().days)[0].length,2)},
 async 'saisie des reglages preservee'(){const h=hub(),a=dev(h),b=dev(h);await idle();b.run("view='set';render()");b.set('s-prot','199');b.set('gh-token','nouveau');goals(a,150);await idle();b.run('syncNow()');await idle();assert.equal(b.els['s-prot'].value,'199');assert.equal(b.els['gh-token'].value,'nouveau')},
 async 'collage avec grammes dans la description'(){const h=hub(),a=dev(h);a.set('f-paste','midi | boîte 150 g de thon | 620 kcal | 48 p | 62 g | 18 l');a.run('parsePaste()');const m=JSON.parse(a.run('JSON.stringify(S.days[cur][0])'));assert.deepEqual([m.kcal,m.prot,m.gluc,m.lip],[620,48,62,18]);await idle()},
 async 'passage de minuit'(){const h=hub(),a=dev(h);const d=a.run('cur');a.clock.t=Date.now()+864e5;a.run('openMeal()');assert.notEqual(a.run('cur'),d);assert.equal(a.run('cur'),a.run('today()'));await idle()},
};
(async()=>{
  const res=await Promise.all(Object.entries(T).map(async([n,f])=>{
    try{await f();return [true,'OK    '+n]}catch(e){return [false,'ECHEC '+n+' : '+String(e.message).split('\n')[0]]}}));
  res.forEach(r=>console.log(r[1]));
  const bad=res.filter(r=>!r[0]).length;
  console.log((res.length-bad)+' / '+res.length+' scénarios réussis');
  process.exit(bad?1:0);
})();
