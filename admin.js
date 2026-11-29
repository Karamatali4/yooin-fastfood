import {F,config,app,auth,db,$,rs,src,today,loadContent,loadImage,uploadImage,loadOrders,when,nice,settle} from './common.js';
let data=null, me=null, tab='reports', dirty=false, timer, staff=[], orders=[], from=today(), to=today(), recovering=false, verifier=null, confirmation=null, verifyId=null;
function toast(m){$('msg').textContent=m;$('msg').hidden=false;clearTimeout(timer);timer=setTimeout(()=>$('msg').hidden=true,5000)}
const field=(name,label,type='text',value='',extra='')=>`<label>${label}<input name="${name}" type="${type}" value="${esc(value)}" ${extra}></label>`;
const intl=m=>{const d=m.replace(/\D/g,'');if(/^03\d{9}$/.test(d))return '+92'+d.slice(1);if(/^923\d{9}$/.test(d))return '+'+d;throw new Error('Mobile 03XXXXXXXXX format mein likhein')};
function captcha(){
  if(verifier)verifier.clear();
  $('recaptcha').innerHTML='<div></div>';
  return verifier=new F.RecaptchaVerifier(auth,$('recaptcha').firstChild,{size:'invisible'});
}
const isAdmin=async u=>(await F.getDoc(F.doc(db,'admins',u.uid))).exists();

F.onAuthStateChanged(auth,async user=>{
  if(recovering)return;
  $('bar').hidden=true;
  if(!user){me=null;return authView('login')}
  try{
    if(!await isAdmin(user)){await F.signOut(auth);return toast('Ye admin account nahi hai')}
    me=user;data=await loadContent();dirty=false;await refresh();panel();
  }catch(e){$('app').textContent=nice(e)}
});

function authView(view){
  const V={
    login:['Admin Login',field('email','Email','email','','autocomplete="username"')+field('password','Password','password','','autocomplete="current-password"'),'Login',['sms','Recover by mobile SMS'],['email','Recover by email']],
    email:['Email Recovery',field('email','Admin email','email'),'Send Reset Link',['login','Back to login']],
    sms:['Mobile Recovery',field('mobile','Verified admin mobile','tel','','placeholder="03XXXXXXXXX"'),'Send Code',['login','Back to login']],
    code:['Set New Password',field('code','6-digit SMS code','text','','inputmode="numeric" autocomplete="one-time-code"')+field('password','New password (8+)','password','','minlength="8" required'),'Change Password',['cancel','Cancel']]
  }[view];
  $('app').innerHTML=`<form class="card auth"><h1>${V[0]}</h1>${V[1]}<button>${V[2]}</button>${V.slice(3).map(([v,t])=>`<button type="button" class="alt" data-view="${v}">${t}</button>`).join('')}</form>`;
  const form=$('app').querySelector('form');
  form.onsubmit=async e=>{
    e.preventDefault();const f=Object.fromEntries(new FormData(form)),btn=form.querySelector('button');btn.disabled=true;
    try{
      if(view==='login')await F.signInWithEmailAndPassword(auth,f.email.trim(),f.password);
      if(view==='email'){await F.sendPasswordResetEmail(auth,f.email.trim());toast('Agar account hai to email bhej di gayi hai');authView('login')}
      if(view==='sms'){confirmation=await F.signInWithPhoneNumber(auth,intl(f.mobile),captcha());authView('code')}
      if(view==='code')await recover(f);
    }catch(err){toast(nice(err))}
    btn.disabled=false;
  };
}
let verified=null;
async function recover(f){
  recovering=true;
  if(!verified){
    const r=await confirmation.confirm(f.code.trim());
    if(F.getAdditionalUserInfo(r).isNewUser){await F.deleteUser(r.user);recovering=false;authView('login');throw new Error('Is mobile se koi admin account linked nahi')}
    if(!await isAdmin(r.user)){await F.signOut(auth);recovering=false;authView('login');throw new Error('Is mobile se koi admin account linked nahi')}
    verified=r.user;
  }
  await F.updatePassword(verified,f.password);
  await F.signOut(auth);verified=null;recovering=false;
  authView('login');toast('Password badal gaya. Ab login karein.');
}

async function refresh(){
  const s=await F.getDocs(F.collection(db,'staff'));staff=s.docs.map(d=>({id:d.id,...d.data()}));
  orders=await loadOrders(from,to);
}
const get=p=>p.split('.').reduce((o,k)=>o[k],data);
const input=(path,label,type='text',cls='grow')=>`<label class="${cls}">${label}<input data-path="${path}" type="${type}" value="${esc(get(path))}"></label>`;
const image=(path,label)=>`<div class="row">${get(path)?`<img class="thumb" src="${esc(src(get(path)))}" alt=""><button class="del" data-clear="${path}">Remove image</button>`:''}<label class="grow">${label} (JPG/PNG/WEBP, max 2 MB)<input type="file" accept="image/jpeg,image/png,image/webp" data-upload="${path}"></label></div>`;

const TABS={reports:'Orders & Reports',staff:'Employees',menu:'Menu',deals:'Deals',brand:'Logo & Details',colors:'Colors',account:'Account'};
const sum=l=>l.reduce((a,o)=>a+o.total,0);
const table=(heads,rows)=>`<div class="scroll"><table><tr>${heads.map(x=>`<th>${x}</th>`).join('')}</tr>${rows.join('')||`<tr><td colspan="${heads.length}">Koi record nahi</td></tr>`}</table></div>`;
function reports(){
  const ok=orders.filter(o=>o.status==='ok'),by={},items={};
  for(const o of ok){
    const s=by[o.staffUid]||={name:o.staffName,n:0,total:0};s.n++;s.total+=o.total;
    for(const l of o.items){const x=items[l.name]||={qty:0,total:0};x.qty+=l.qty;x.total+=l.qty*l.price}
  }
  return `<div class="card"><div class="row"><label class="grow">From<input type="date" id="from" value="${from}"></label><label class="grow">To<input type="date" id="to" value="${to}"></label><button data-act="show">Show</button><button class="alt" data-act="today">Today</button></div>
    <div><div class="big">${rs(sum(ok))}</div>${ok.length} orders</div></div>
    <div class="card"><h2>Employee ke hisaab se</h2>${table(['Employee','Orders','Amount'],Object.values(by).map(s=>`<tr><td>${esc(s.name)}</td><td>${s.n}</td><td>${rs(s.total)}</td></tr>`))}</div>
    <div class="card"><h2>Items ki sale</h2>${table(['Item','Qty','Amount (menu price)'],Object.entries(items).sort((a,b)=>b[1].qty-a[1].qty).map(([n,x])=>`<tr><td>${esc(n)}</td><td>${x.qty}</td><td>${rs(x.total)}</td></tr>`))}</div>
    <div class="card"><h2>Tamam orders</h2>${table(['Time','Employee','Order','Amount',''],orders.map(o=>`<tr class="${o.status==='ok'?'':'off'}"><td>${when(o)}${o.pending?'<br><b>Sync baqi</b>':''}${o.syncedAt&&o.syncedAt.toDate()-o.createdAt.toDate()>6e5?'<br><small>Der se sync: '+when({createdAt:o.syncedAt})+'</small>':''}</td><td>${esc(o.staffName)}</td><td>${o.items.map(l=>`${l.qty} x ${esc(l.name)} @ ${l.price}`).join('<br>')}${o.delivery?`<br>Delivery ${rs(o.delivery)}`:''}${o.discount?`<br>Discount ${rs(o.discount)}`:''}${o.note?`<br><small>${esc(o.note)}</small>`:''}</td><td>${rs(o.total)}</td><td><button class="${o.status==='ok'?'del':'alt'}" data-order="${o.id}">${o.status==='ok'?'Cancel':'Restore'}</button></td></tr>`))}</div>`;
}
const VIEWS={
  reports,
  staff:()=>`<form class="card" id="addStaff"><h2>Naya employee</h2>${field('name','Naam','text','','required maxlength="60"')}${field('email','Email (login ke liye)','email','','required')}${field('phone','Mobile','tel')}${field('password','Pehla password (8+)','password','','required minlength="8" autocomplete="new-password"')}<button>Add Employee</button></form>
    <div class="card"><h2>Employees</h2>${table(['Naam','Email / Mobile','Status',''],staff.map(s=>`<tr><td>${esc(s.name)}</td><td>${esc(s.email)}<br>${esc(s.phone||'')}</td><td>${s.active?'Active':'Band'}</td><td><button class="${s.active?'del':'alt'}" data-staff="${s.id}">${s.active?'Disable':'Enable'}</button> <button class="alt" data-resetmail="${esc(s.email)}">Password email</button></td></tr>`))}</div>`,

  menu:()=>data.categories.map((c,i)=>`<div class="card"><div class="row">${input(`categories.${i}.name`,'Category name')}<button class="del" data-del="categories" data-i="${i}">Delete category</button></div>${image(`categories.${i}.image`,'Category photo')}
    ${c.items.map((_,j)=>`<div class="row">${input(`categories.${i}.items.${j}.name`,'Item name')}${input(`categories.${i}.items.${j}.price`,'Price (Rs)','number','num')}<button class="del" data-del="categories.${i}.items" data-i="${j}">Delete</button></div>`).join('')}
    <button class="alt" data-new="item" data-i="${i}">+ Add item</button></div>`).join('')+'<button data-new="category">+ Add new category</button>',
  deals:()=>data.deals.map((d,i)=>`<div class="card"><div class="row">${input(`deals.${i}.name`,'Deal name')}${input(`deals.${i}.price`,'Price (Rs)','number','num')}<button class="del" data-del="deals" data-i="${i}">Delete</button></div>
    <label>Deal mein kya hai (har cheez nayi line par)<textarea rows="4" data-lines="deals.${i}.includes">${esc(d.includes.join('\n'))}</textarea></label>${image(`deals.${i}.image`,'Deal photo')}</div>`).join('')+'<button data-new="deal">+ Add new deal</button>',
  brand:()=>`<div class="card"><h2>Logo</h2><p>App ke upar sirf logo nazar aata hai. Saaf tasveer upload karein; khali chorein to flyer wala logo dikhega.</p>${image('settings.logo','Logo')}<h2>Main photo</h2>${image('settings.hero','Main photo')}</div>
    <div class="card"><h2>Details</h2>${[['name1','Brand name (pehla hissa)'],['name2','Brand name (rangeen hissa)'],['subtitle','Subtitle'],['tagline','Tagline'],['slogan','Slogan'],['phone','Phone'],['whatsapp','WhatsApp number (92XXXXXXXXXX)'],['address','Address'],['areas','Delivery areas (comma se alag)']].map(([k,l])=>input('settings.'+k,l,'text','')).join('')}${input('settings.deliveryFee','Delivery charges (Rs)','number','')}${input('settings.freeMin','Order limit (Rs)','number','')}<label>Charges kab lagein<select data-path="settings.feeRule">${[['below','Limit se kam order par (limit ya zyada par free)'],['above','Limit ya zyada ke order par'],['all','Har delivery order par']].map(([v,t])=>`<option value="${v}" ${data.settings.feeRule===v?'selected':''}>${t}</option>`).join('')}</select></label></div>`,
  colors:()=>`<div class="card"><h2>App colors</h2><p>3 colors aur har ek ka % chunein. Sab se zyada % wala color background banta hai, doosra buttons aur headings, teesra cards.</p>
    <div class="row"><button class="alt" data-preset="0">Blue / Yellow / White</button><button class="alt" data-preset="1">Original (flyer)</button><button class="alt" data-preset="2">Red / White / Yellow</button></div>
    ${data.settings.theme.map((_,i)=>`<div class="row">${input(`settings.theme.${i}.color`,'Color '+(i+1),'color','num')}<label class="grow"><span>Percentage: <output id="pct${i}"></output></span><input type="range" min="0" max="100" step="5" data-path="settings.theme.${i}.pct" value="${data.settings.theme[i].pct}"></label></div>`).join('')}
    <div class="share" id="share"></div><div class="preview" id="preview"><h3>Preview</h3><div>Zinger Burger <b>Rs 350</b><span class="b">Add</span></div></div></div>`,
  account:()=>`<form class="card" id="passForm"><h2>Password badlein</h2><p>${esc(me.email)}</p>${field('current','Current password','password','','required')}${field('password','New password (8+)','password','','required minlength="8"')}<button>Update Password</button></form>
    <form class="card" id="mobileForm"><h2>Recovery mobile</h2><p>${me.phoneNumber?'Verified: '+esc(me.phoneNumber):'Abhi koi mobile verified nahi. SMS recovery ke liye verify karein.'}</p>${verifyId?field('code','SMS code','text','','required inputmode="numeric"')+'<button>Verify Code</button>':field('mobile','Mobile','tel','','required placeholder="03XXXXXXXXX"')+'<button>Send Code</button>'}</form>`
};
const PRESETS=[[['#0b3d91',90],['#ffd400',60],['#ffffff',30]],[['#100b0a',90],['#ffc61a',60],['#1d1412',30]],[['#b3121a',90],['#ffffff',60],['#ffd400',30]]];

function panel(){
  $('app').innerHTML=`<div class="row" style="justify-content:space-between;align-items:center"><h1>Admin Panel</h1><div class="row"><a href="index.html" target="_blank">View app</a><a href="staff.html" target="_blank">Staff page</a><button class="alt" data-logout>Logout</button></div></div>
  <nav>${Object.entries(TABS).map(([k,v])=>`<button data-tab="${k}" ${k===tab?'aria-current="page"':''}>${v}</button>`).join('')}</nav>${VIEWS[tab]()}`;
  $('bar').hidden=!['menu','deals','brand','colors'].includes(tab);$('dirty').textContent=dirty?'Unsaved changes':'';
  if(tab==='colors')preview();
  submit('addStaff',addStaff);submit('passForm',changePassword);submit('mobileForm',mobile);
}
function submit(id,fn){
  const form=$(id);if(!form)return;
  form.onsubmit=async e=>{e.preventDefault();const btn=form.querySelector('button');btn.disabled=true;
    try{await fn(Object.fromEntries(new FormData(form)))}catch(err){toast(nice(err))}btn.disabled=false};
}
async function addStaff(f){
  const name=f.name.trim(),email=f.email.trim();
  if(!name)throw new Error('Naam likhein');
  if(!navigator.onLine)throw new Error('Employee add karne ke liye internet zaroori hai');
  // alag app instance, taake admin logout na ho
  const second=F.initializeApp(config,'new-staff-'+Date.now());
  try{
    const a2=F.getAuth(second);await F.setPersistence(a2,F.inMemoryPersistence);
    const {user}=await F.createUserWithEmailAndPassword(a2,email,f.password);
    try{await F.setDoc(F.doc(db,'staff',user.uid),{name,email,phone:f.phone.trim(),active:true,createdAt:F.serverTimestamp()})}
    catch(e){await F.deleteUser(user);throw e}
  }finally{await F.deleteApp(second)}
  await refresh();panel();toast(name+' add ho gaya');
}
async function changePassword(f){
  await F.reauthenticateWithCredential(me,F.EmailAuthProvider.credential(me.email,f.current));
  await F.updatePassword(me,f.password);panel();toast('Password badal gaya');
}
async function mobile(f){
  if(!verifyId){verifyId=await new F.PhoneAuthProvider(auth).verifyPhoneNumber(intl(f.mobile),captcha());panel();return toast('Code bhej diya gaya')}
  const cred=F.PhoneAuthProvider.credential(verifyId,f.code.trim());
  if(me.phoneNumber)await F.updatePhoneNumber(me,cred);else await F.linkWithCredential(me,cred);
  verifyId=null;await me.reload();me=auth.currentUser;panel();toast('Mobile verify ho gaya');
}
function validate(){
  const price=v=>{const n=Math.round(+v);if(!(n>0&&n<=1000000))throw new Error('Har price 0 se zyada likhein');return n};
  const name=v=>{if(!v.trim())throw new Error('Har category, item aur deal ka naam likhein');return v.trim()};
  for(const c of data.categories){c.name=name(c.name);for(const i of c.items){i.name=name(i.name);i.price=price(i.price)}}
  for(const d of data.deals){d.name=name(d.name);d.price=price(d.price);d.includes=d.includes.map(x=>x.trim()).filter(Boolean)}
  data.settings.freeMin=Math.max(0,Math.round(+data.settings.freeMin)||0);
  data.settings.deliveryFee=Math.max(0,Math.round(+data.settings.deliveryFee)||0);
  data.settings.whatsapp=data.settings.whatsapp.replace(/\D/g,'');
}
function preview(){
  const t=data.settings.theme,sum=t.reduce((a,x)=>a+x.pct,0)||1;
  t.forEach((x,i)=>$('pct'+i).textContent=x.pct+'%');
  $('share').innerHTML=t.map(x=>`<span style="background:${x.color};width:${x.pct/sum*100}%"></span>`).join('');
  applyTheme(t,$('preview'));
}
function changed(){dirty=true;$('dirty').textContent='Unsaved changes'}
function set(path,value){const k=path.split('.'),last=k.pop();k.reduce((o,x)=>o[x],data)[last]=value;changed()}
const uid=()=>'n'+Date.now().toString(36)+Math.random().toString(36).slice(2,6);

document.addEventListener('input',e=>{
  const d=e.target.dataset;
  if(d.path){set(d.path,e.target.type==='range'?+e.target.value:e.target.value);if(tab==='colors')preview()}
  if(d.lines)set(d.lines,e.target.value.split('\n'));
});
document.addEventListener('change',async e=>{
  const path=e.target.dataset.upload,file=path&&e.target.files[0];if(!file)return;
  const target=get(path.slice(0,path.lastIndexOf('.'))),key=path.slice(path.lastIndexOf('.')+1);
  try{target[key]=await uploadImage(file,path==='settings.logo');changed();panel();toast('Tasveer upload ho gayi. Ab Save Changes dabayein.')}catch(err){toast(nice(err))}
});
document.addEventListener('click',async e=>{
  const b=e.target.closest('button');if(!b)return;const d=b.dataset;
  if(d.view==='cancel'){await F.signOut(auth);recovering=false;verified=null;return authView('login')}
  if(d.view)return authView(d.view);
  try{
    if(d.act){if(d.act==='today')from=to=today();else{from=$('from').value;to=$('to').value;if(!from||!to||from>to)return toast('Sahi dates chunein')}orders=await loadOrders(from,to);return panel()}
    if(d.order){const o=orders.find(x=>x.id===d.order);if(o.status==='ok'&&!armed(b,'Confirm'))return;const status=o.status==='ok'?'cancelled':'ok';await settle(F.updateDoc(F.doc(db,'orders',o.id),{status}),x=>toast(nice(x)));o.status=status;return panel()}
    if(d.staff){const s=staff.find(x=>x.id===d.staff);await settle(F.updateDoc(F.doc(db,'staff',s.id),{active:!s.active}),x=>toast(nice(x)));s.active=!s.active;return panel()}
    if(d.resetmail){await F.sendPasswordResetEmail(auth,d.resetmail);return toast('Password reset email bhej di')}
  }catch(err){return toast(nice(err))}
  if(d.tab){tab=d.tab;if(tab==='reports'){try{orders=await loadOrders(from,to)}catch(err){toast(nice(err))}}return panel()}
  if('logout' in d){if(dirty&&!armed(b,'Unsaved changes. Click again'))return;dirty=false;return F.signOut(auth)}
  if(d.del){if(!armed(b,'Click again to delete'))return;get(d.del).splice(+d.i,1);changed();panel()}
  if(d.clear){set(d.clear,'');panel()}
  if(d.new){
    if(d.new==='category')data.categories.push({id:uid(),name:'',image:'',items:[]});
    if(d.new==='item')data.categories[+d.i].items.push({id:uid(),name:'',price:''});
    if(d.new==='deal')data.deals.push({id:uid(),name:'',price:'',image:'',includes:[]});
    changed();panel();
  }
  if(d.preset){data.settings.theme=PRESETS[+d.preset].map(([color,pct])=>({color,pct}));changed();panel()}
});
function armed(b,text){if(b.dataset.armed)return true;const old=b.textContent;b.dataset.armed=1;b.textContent=text;setTimeout(()=>{delete b.dataset.armed;b.textContent=old},3000);return false}
$('saveBtn').onclick=async()=>{
  try{validate();const done=await settle(F.setDoc(F.doc(db,'app','content'),data),x=>toast(nice(x)));dirty=false;panel();toast(done?'Save ho gaya':'Phone mein save ho gaya, internet aane par sync hoga')}catch(err){toast(nice(err))}
};
addEventListener('beforeunload',e=>{if(dirty)e.preventDefault()});
