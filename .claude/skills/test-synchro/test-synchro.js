// Tests de la synchro Sèche : appareils simulés, faux GitHub. Voir SKILL.md.
const path=require('path'),fs=require('fs'),vm=require('vm'),assert=require('assert');
const html=fs.readFileSync(process.argv[2]||path.join(__dirname,'../../../seche/index.html'),'utf8');
const src=html.match(/<script>([\s\S]*)<\/script>/)[1];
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
const imp=t=>'importText('+JSON.stringify(t)+')';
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
 async 'repas modifie : envoye aux autres appareils, sans doublon'(){const h=hub(),a=dev(h);await idle();a.run("S.days[cur]=[{id:'m1',moment:'midi',desc:'riz',kcal:500,prot:20,gluc:80,lip:5}];save()");await idle();const b=dev(h);await idle();
  a.run("openMeal('m1')");assert.equal(a.els['f-desc'].value,'riz');assert.equal(a.els['f-kcal'].value,500);a.set('f-desc','riz poulet');a.set('f-prot','45');a.run('saveMeal()');await idle();b.run('syncNow()');await idle();
  for(const d of[a,b]){const l=JSON.parse(d.run('JSON.stringify(S.days[cur])'));assert.equal(l.length,1);assert.equal(l[0].desc,'riz poulet');assert.equal(l[0].prot,45);assert.equal(l[0].kcal,500)}},
 async 'repas modifie des deux cotes : le plus recent gagne'(){const h=hub(),a=dev(h);await idle();a.run("S.days[cur]=[{id:'m1',moment:'midi',desc:'v0',kcal:1}];save()");await idle();const b=dev(h);await idle();
  const ed=(d,t)=>{d.run("openMeal('m1')");d.set('f-desc',t);d.run('saveMeal()')};a.run('navigator.onLine=false');b.run('navigator.onLine=false');ed(b,'ancien');await new Promise(r=>setTimeout(r,8));ed(a,'recent');await idle();
  for(const d of[a,b,a]){d.run('navigator.onLine=true;syncNow()');await idle()}for(const d of[a,b])assert.equal(d.run('S.days[cur][0].desc'),'recent')},
 async 'repas supprime ailleurs : la suppression gagne'(){const h=hub(),a=dev(h);await idle();a.run("S.days[cur]=[{id:'m1',moment:'midi',desc:'x',kcal:1}];save()");await idle();const b=dev(h);await idle();a.run("delMeal('m1')");b.run("openMeal('m1')");b.set('f-desc','y');b.run('saveMeal()');await idle();a.run('syncNow()');await idle();b.run('syncNow()');await idle();for(const d of[a,b])assert.equal(d.run('(S.days[cur]||[]).length'),0)},
 async 'fenetre ouverte a minuit : le repas reste au bon jour'(){const h=hub(),a=dev(h);await idle();const d=a.run('cur');a.run('openMeal()');a.set('f-desc','tard');a.clock.t=Date.now()+864e5;a.run('rollDay()');a.run('saveMeal()');assert.equal(a.run(`(S.days['${d}']||[]).length`),1);await idle()},
 async 'pesee passee ajoutee puis corrigee'(){const h=hub(),a=dev(h),b=dev(h);await idle();for(const v of['80,5','79.9']){a.run('openWeight(shift(today(),-3))');a.set('p-kg',v);a.run('saveWeightDlg()');await idle();b.run('syncNow()');await idle();assert.equal(b.run('S.weights[shift(today(),-3)]'),+v.replace(',','.'))}assert.equal(b.run('S.weights[today()]'),undefined)},
 async 'virgule acceptee pour le poids et les repas'(){for(const i of['w-in','p-kg','f-kcal','f-prot','f-gluc','f-lip','f-fib']){const t=html.match(new RegExp('<input id="'+i+'"[^>]*>'))[0];assert.match(t,/type="text"/);assert.match(t,/inputmode="decimal"/)}
  const h=hub(),a=dev(h);await idle();a.set('w-in','79,8');a.run('saveWeight()');assert.equal(a.run('S.weights[today()]'),79.8);a.set('w-in','abc');a.run('saveWeight()');assert.equal(a.run('S.weights[today()]'),79.8);
  a.run('openMeal()');a.set('f-desc','riz');a.set('f-kcal','1 250,5');a.set('f-prot','20,3');a.run('saveMeal()');assert.equal(a.run('S.days[cur][0].kcal'),1250.5);assert.equal(a.run('S.days[cur][0].prot'),20.3);await idle()},
 async 'poids affiche avec une virgule, garde en nombre'(){const h=hub(),a=dev(h);await idle();a.run("S.weights[shift(today(),-8)]=80.5;S.days[today()]=[{id:'1',moment:'midi',desc:'riz',kcal:1}]");a.set('w-in','79.8');a.run('saveWeight();renderStats()');
  assert.equal(a.els['w-now'].textContent,'79,8 kg');assert.equal(a.els['w-delta'].textContent,'-0,70 kg / sem');assert.match(a.els['w-list'].innerHTML,/79,8 kg/);assert.match(a.els['weeks'].innerHTML,/79,8 kg/);
  a.run('openWeight(today())');assert.equal(a.els['p-kg'].value,'79,8');a.run('saveWeightDlg()');assert.strictEqual(a.run('S.weights[today()]'),79.8);
  a.run('openWeight(shift(today(),-1))');assert.equal(a.els['p-kg'].value,'');await idle()},
 async 'fibres : anciennes donnees lisibles, jamais comptees comme zero'(){const h=hub(),old={goals:{prot:170,kcal:2000,gluc:200,lip:60},goalsAt:5,weights:{},weightsAt:{},days:{},deleted:[]};
  const probe=dev(hub()),t=probe.run('today()'),y=probe.run('shift(today(),-1)');old.days[y]=[{id:'v',moment:'midi',desc:'riz',kcal:300,prot:6,gluc:65,lip:1}];h.text=JSON.stringify(old);h.rev=1;
  const a=dev(h,old),b=dev(h);await idle();for(const d of[a,b]){assert.equal(d.run('S.goals.fib'),30);assert.equal(d.run('S.goals.prot'),170)}
  a.run('renderStats()');assert.match(a.els['avg'].innerHTML,/Fibres[^—]*—/);a.run('cur=shift(today(),-1);render()');assert.equal(a.els['n-fib'].textContent,'—');assert.ok(!/fib/.test(a.els['meals'].innerHTML));
  a.run("cur=today();openMeal()");for(const[k,v]of Object.entries({desc:'lentilles',kcal:'400',prot:'25',gluc:'50',lip:'2','fib':'12,5'}))a.set('f-'+k,v);a.run('saveMeal();renderStats()');assert.match(a.els['avg'].innerHTML,/>13 g</);await idle();b.run('syncNow()');await idle();
  assert.equal(b.run("S.days['"+t+"'][0].fib"),12.5);assert.equal(b.run("S.days['"+y+"'][0].fib"),undefined);
  a.run("cur='"+y+"';openMeal('v')");assert.equal(a.els['f-fib'].value,'');a.run('saveMeal()');assert.equal(a.run('S.days[cur][0].fib'),null);await idle()},
 async 'fibres : objectif synchronise'(){const h=hub(),a=dev(h),b=dev(h);await idle();a.set('s-fib','35');goals(a,150);await idle();b.run('syncNow()');await idle();assert.equal(b.run('S.goals.fib'),35);const n=h.puts;b.run('syncNow()');a.run('syncNow()');await idle();assert.equal(h.puts,n)},
 async 'fibres : anciens objectifs par defaut ne gagnent pas'(){const h=hub();h.text=JSON.stringify({goals:{prot:160,kcal:2100,gluc:220,lip:65},weights:{},days:{}});h.rev=1;const a=dev(h,{goals:{prot:180,kcal:2100,gluc:220,lip:65}});await idle();assert.equal(a.run('S.goals.prot'),180)},
 async 'fibres : collage et habituels'(){const h=hub(),a=dev(h);await idle();
  a.run(imp('midi | pain riche en fibres | 620 kcal | 48 p | 62 g | 18 l | 6,5 f\nsoir | soupe | 200 kcal | 5 g prot | 20 g gluc | 4 g lip | 8 g de fibres\nmatin | skyr | 151 kcal | 20 p | 12 g | 1 l\nsnack | pomme | 80 kcal | 0 p | 20 g | 0 l | 0 f'));
  assert.deepEqual(JSON.parse(a.run('JSON.stringify(S.days[cur].map(m=>[m.gluc,m.fib]))')),[[62,6.5],[20,8],[12,null],[20,0]]);
  a.run("addHabit('soupe',.5);addHabit('skyr',2)");assert.deepEqual(JSON.parse(a.run('JSON.stringify(S.days[cur].slice(4).map(m=>m.fib))')),[4,null]);
  const f=JSON.parse(a.run("JSON.stringify(parseText('Ce midi, wrap : 500 kcal, 30 g de protéines, 45 g de glucides, 15 g de lipides et 7 g de fibres.').meals[0].m)"));assert.deepEqual([f.gluc,f.lip,f.fib],[45,15,7]);
  assert.ok(JSON.parse(a.run('JSON.stringify(parseText(CONSIGNE).meals)')).every(x=>x.m.fib>0))},
 async 'pesee supprimee : ne revient pas'(){const h=hub(),a=dev(h);await idle();a.set('w-in','80');a.run('saveWeight()');await idle();const b=dev(h);await idle();assert.equal(b.run('S.weights[today()]'),80);a.run('openWeight(today())');a.run('delWeight()');await idle();b.run('syncNow()');await idle();a.run('syncNow()');await idle();
  for(const d of[a,b])assert.equal(d.run('S.weights[today()]'),undefined);assert.equal(Object.keys(h.data().weights).length,0);const n=h.puts;b.run('syncNow()');await idle();assert.equal(h.puts,n);
  b.set('w-in','81');b.run('saveWeight()');await idle();a.run('syncNow()');await idle();assert.equal(a.run('S.weights[today()]'),81)},
 async 'ancienne pesee sans date supprimable'(){const h=hub();h.text=JSON.stringify({weights:{'2026-12-01':81},days:{},deleted:[]});h.rev=1;const a=dev(h),b=dev(h);await idle();a.run("openWeight('2026-12-01')");a.run('delWeight()');await idle();b.run('syncNow()');await idle();for(const d of[a,b])assert.equal(d.run("S.weights['2026-12-01']"),undefined)},
 async 'pesee aberrante ou future refusee'(){const h=hub(),a=dev(h);await idle();a.run('openWeight(today())');a.set('p-kg','798');a.run('saveWeightDlg()');assert.equal(a.run('Object.keys(S.weights).length'),0);a.set('p-kg','79.8');a.set('p-date',a.run('shift(today(),1)'));a.run('saveWeightDlg()');assert.equal(a.run('Object.keys(S.weights).length'),0)},
 async 'collage : reponse de Claude ajoutee directement'(){const h=hub(),a=dev(h);await idle();
  a.run(imp("Voilà tes repas :\n\n```\nmatin | skyr 150 g, avoine | 420 kcal | 32 p | 58 g | 7 l\n- **Midi** | riz poulet | 1 250 kcal | 62,5 p | 90 g | 21 l\n```\nBon appétit !"));
  const l=JSON.parse(a.run('JSON.stringify(S.days[cur])')).map(m=>[m.moment,m.desc,m.kcal,m.prot,m.gluc,m.lip]);
  assert.deepEqual(l,[['matin','skyr 150 g, avoine',420,32,58,7],['midi','riz poulet',1250,62.5,90,21]]);await idle();assert.equal(Object.values(h.data().days)[0].length,2)},
 async 'collage : tableau, unites completes, total ignore'(){const h=hub(),a=dev(h);await idle();
  a.run(imp("| Moment | Repas | Calories | Protéines | Glucides | Lipides |\n|---|:---|---|---|---|---|\n| Dîner | pâtes | 700 kcal | 48 g prot | 62 g gluc | 18 g lip |\n| Goûter | pomme | 80 | 0 | 20 | 0 |\n| Total | | 780 kcal | 48 g | 82 g | 18 g |"));
  assert.deepEqual(JSON.parse(a.run('JSON.stringify(S.days[cur])')).map(m=>[m.moment,m.desc,m.kcal,m.prot,m.gluc,m.lip]),[['soir','pâtes',700,48,62,18],['snack','pomme',80,0,20,0]])},
 async 'collage : autre jour et poids'(){const h=hub(),a=dev(h);await idle();
  a.run(imp("hier | soir | pizza | 900 kcal | 35 p | 110 g | 32 l\npoids | 79,4 kg\nhier | poids | 79.8"));
  assert.equal(a.run('S.days[shift(today(),-1)][0].desc'),'pizza');assert.equal(a.run('(S.days[today()]||[]).length'),0);assert.equal(a.run('S.weights[today()]'),79.4);assert.equal(a.run('S.weights[shift(today(),-1)]'),79.8)},
 async 'collage : moment absent ou auto, heure actuelle'(){const h=hub(),a=dev(h);await idle();const d=new Date();d.setHours(13,0,0,0);a.clock.t=+d;
  a.run(imp("auto | riz | 300 kcal | 6 p | 65 g | 1 l\noeufs | 150 kcal | 13 p | 1 g | 10 l"));assert.deepEqual(JSON.parse(a.run('JSON.stringify(S.days[cur])')).map(m=>[m.moment,m.desc]),[['midi','riz'],['midi','oeufs']])},
 async 'collage : texte libre demande une verification'(){const h=hub(),a=dev(h);await idle();const t="Ce midi, sandwich au thon : environ 620 kcal, 48 g de protéines, 62 g de glucides et 18 g de lipides.";
  a.run(imp(t));assert.equal(a.run('(S.days[cur]||[]).length'),0);assert.equal(a.els['f-paste'].value,t);a.run('parsePaste()');
  assert.deepEqual(JSON.parse(a.run('JSON.stringify(S.days[cur])')).map(m=>[m.moment,m.kcal,m.prot,m.gluc,m.lip]),[['midi',620,48,62,18]])},
 async 'collage : rien de reconnu, rien ajoute ni affiche'(){const h=hub(),a=dev(h);await idle();for(const t of['motdepasse123','a | b','midi | x | plein | 3 p','demain | midi | x | 99999 kcal | 1 p | 1 g | 1 l'])a.run(imp(t));assert.equal(a.run('Object.keys(S.days).length'),0);a.run(imp('motdepasse123'));assert.equal(a.els['f-paste'].value,'')},
 async 'collage : ligne douteuse, rien ajoute sans accord'(){const h=hub(),a=dev(h);await idle();a.run(imp("midi | riz | 300 kcal | 6 p | 65 g | 1 l\nsoir | soupe | je ne sais pas"));assert.equal(a.run('(S.days[cur]||[]).length'),0);assert.match(a.els['f-paste'].value,/soupe/)},
 async 'collage : deja colle, pas de doublon'(){const h=hub(),a=dev(h);await idle();const t="midi | riz | 300 kcal | 6 p | 65 g | 1 l";a.run('confirm=()=>false;'+imp(t));a.run(imp(t));assert.equal(a.run('S.days[cur].length'),1);a.run('confirm=()=>true;'+imp(t));assert.equal(a.run('S.days[cur].length'),2)},
 async 'collage : annuler, y compris apres une synchro'(){const h=hub(),a=dev(h);await idle();a.set('w-in','80');a.run('saveWeight()');await idle();
  a.run(imp("midi | riz | 300 kcal | 6 p | 65 g | 1 l\npoids | 79\nhier | poids | 81")+';undoKeep=undoFn');await idle();assert.equal(a.run('S.days[cur].length'),1);a.run('undoKeep()');await idle();const b=dev(h);await idle();
  for(const d of[a,b]){assert.equal(d.run('(S.days[cur]||[]).length'),0);assert.equal(d.run('S.weights[today()]'),80);assert.equal(d.run('S.weights[shift(today(),-1)]'),undefined)}},
 async 'consigne donnee a Claude : son exemple est reconnu'(){const h=hub(),a=dev(h);await idle();const r=JSON.parse(a.run('JSON.stringify(parseText(CONSIGNE))'));assert.equal(r.bad.length,0);assert.ok(r.meals.length>=2);assert.ok(r.weights.length>=1);a.run('importText(CONSIGNE)');assert.equal(a.run('Object.keys(S.days).length'),0)},
 async 'habituels : frequents d abord, noms rapproches, ajout en un geste'(){const h=hub(),a=dev(h);await idle();
  a.run("S.days[shift(today(),-2)]=[{id:'1',moment:'midi',desc:'Daunat thon œuf',kcal:553,prot:20,gluc:70,lip:21},{id:'2',moment:'soir',desc:'pizza',kcal:900,prot:35,gluc:110,lip:32}];S.days[shift(today(),-1)]=[{id:'3',moment:'midi',desc:'daunat thon oeuf ',kcal:553,prot:20,gluc:70,lip:21}];render()");
  assert.deepEqual(JSON.parse(a.run('JSON.stringify(habits().map(x=>[x.key,x.n]))')),[['daunat thon oeuf',2],['pizza',1]]);
  a.run("addHabit('daunat thon oeuf',1);undoKeep=undoFn");assert.equal(a.run('S.days[cur][0].kcal'),553);await idle();assert.equal(Object.keys(h.data().days).length,3);
  a.run('undoKeep()');await idle();assert.equal(a.run('(S.days[cur]||[]).length'),0);assert.equal((h.data().days[a.run('cur')]||[]).length,0)},
 async 'habituels : demi et double portion sans deformer le produit'(){const h=hub(),a=dev(h);await idle();a.run(imp('midi | skyr | 151 kcal | 20,3 p | 12 g | 1 l'));
  a.run("addHabit('skyr',.5);addHabit('skyr',2);addHabit('skyr',.5)");
  assert.deepEqual(JSON.parse(a.run('JSON.stringify(S.days[cur].map(m=>[m.desc,m.kcal]))')),[['skyr',151],['skyr (½)',75.5],['skyr (×2)',302],['skyr (½)',75.5]]);
  assert.deepEqual(JSON.parse(a.run('JSON.stringify(habits().map(x=>[x.desc,x.n,x.kcal,x.prot]))')),[['skyr',4,151,20.3]])},
 async 'habituels : la derniere correction gagne, meme sur un autre appareil'(){const h=hub(),a=dev(h);await idle();
  a.run("S.days[shift(today(),-3)]=[{id:'v',moment:'midi',desc:'wrap',kcal:400,prot:20,gluc:40,lip:15}];S.days[shift(today(),-1)]=[{id:'w',moment:'midi',desc:'wrap',kcal:400,prot:20,gluc:40,lip:15}];save();cur=shift(today(),-3);openMeal('v')");
  a.set('f-kcal','450');a.run('saveMeal()');await idle();const b=dev(h);await idle();for(const d of[a,b])assert.equal(d.run("habits()[0].kcal"),450);
  b.run('cur=today();'+imp('soir | wrap | 480 kcal | 25 p | 42 g | 16 l'));assert.equal(b.run('habits()[0].kcal'),480)},
 async 'habituels : moment, repas vides ignores, texte echappe'(){const h=hub(),a=dev(h);await idle();const d=new Date();d.setHours(20,0,0,0);a.clock.t=+d;
  a.run("S.days[shift(today(),-1)]=[{id:'1',moment:'matin',desc:\"<b>l'été\",kcal:100,prot:1,gluc:1,lip:1},{id:'2',moment:'midi',desc:'',kcal:50},{id:'3',moment:'midi',desc:'eau',kcal:0},{id:'4',moment:'midi',kcal:9}];cur=today();render()");
  assert.equal(a.run('habits().length'),1);assert.ok(!/<b>/.test(a.els['habits'].innerHTML));
  a.run("addHabit('b l ete',1)");assert.equal(a.run('S.days[cur][0].moment'),'soir');a.run("cur=shift(today(),-5);addHabit('b l ete',1)");assert.equal(a.run('S.days[cur][0].moment'),'soir');
  a.run("addHabit('inconnu',1)");assert.equal(a.run('S.days[cur].length'),1)},
 async 'habituels : recherche sans accent'(){const h=hub(),a=dev(h);await idle();a.run(imp('midi | pâtes à la crème | 700 kcal | 20 p | 90 g | 25 l\nsoir | riz | 300 kcal | 6 p | 65 g | 1 l'));
  a.set('h-q','PATES creme');a.run('fillHabits()');assert.match(a.els['h-list'].innerHTML,/pâtes/);assert.ok(!/riz/.test(a.els['h-list'].innerHTML))},
};
(async()=>{
  const res=await Promise.all(Object.entries(T).map(async([n,f])=>{
    try{await f();return [true,'OK    '+n]}catch(e){return [false,'ECHEC '+n+' : '+String(e.message).split('\n')[0]]}}));
  res.forEach(r=>console.log(r[1]));
  const bad=res.filter(r=>!r[0]).length;
  console.log((res.length-bad)+' / '+res.length+' scénarios réussis');
  process.exit(bad?1:0);
})();
