import {F,auth,db,$,rs,today,watchContent,watchOrders,when,nice} from './common.js';
let stops=[], stopOrders=null, me=null, menu=null, cart={}, orders=[], day=today(), timer, form={delivery:'',discount:'',note:''};
function toast(m){$('msg').textContent=m;$('msg').hidden=false;clearTimeout(timer);timer=setTimeout(()=>$('msg').hidden=true,5000)}

const stopAll=()=>{stops.forEach(f=>f());stops=[];if(stopOrders)stopOrders();stopOrders=null};
const fail=e=>toast(nice(e));
function listen(){
  if(stopOrders)stopOrders();
  orders=[];
  stopOrders=watchOrders(day,day,me.uid,o=>{orders=o;render()},fail);
}
F.onAuthStateChanged(auth,user=>{
  stopAll();cart={};me=null;menu=null;
  if(!user)return login();
  $('app').textContent='Loading…';
  stops.push(F.onSnapshot(F.doc(db,'staff',user.uid),{includeMetadataChanges:true},s=>{
    if(!s.exists()&&s.metadata.fromCache){if(!navigator.onLine)$('app').textContent='Pehli dafa internet ke sath login karein.';return}
    if(!s.exists()||!s.data().active){stopAll();F.signOut(auth);return toast('Ye employee account active nahi hai')}
    if(me)return;
    me={uid:user.uid,name:s.data().name};
    stops.push(watchContent(c=>{menu=c;render()},()=>$('app').textContent='Menu load nahi hua. Ek dafa internet ke sath kholein.'));
    listen();
  },fail));
});
addEventListener('online',()=>render());addEventListener('offline',()=>render());
function login(){
  $('app').innerHTML=`<form class="card auth"><h1>Staff Login</h1><label>Email<input name="email" type="email" required></label><label>Password<input name="password" type="password" required></label><button>Login</button><button type="button" class="alt" id="forgot">Forgot password?</button></form>`;
  const f=$('app').querySelector('form');
  f.onsubmit=async e=>{e.preventDefault();try{await F.signInWithEmailAndPassword(auth,f.email.value.trim(),f.password.value)}catch(err){toast(nice(err))}};
  $('forgot').onclick=async()=>{
    if(!f.email.value)return toast('Pehle apni email likhein');
    try{await F.sendPasswordResetEmail(auth,f.email.value.trim());toast('Agar account hai to email bhej di gayi hai')}catch(err){toast(nice(err))}
  };
}
const items=()=>Object.fromEntries([...menu.categories.flatMap(c=>c.items),...menu.deals].map(i=>[i.id,i]));
const lines=()=>{const all=items();return Object.entries(cart).filter(([id])=>all[id]).map(([id,qty])=>({name:all[id].name,price:all[id].price,qty}))};
const num=v=>Math.max(0,Math.round(+v)||0);
const total=()=>lines().reduce((a,l)=>a+l.price*l.qty,0)+num(form.delivery)-num(form.discount);

function render(){
  if(!me||!menu)return;
  const focus=document.activeElement?.dataset?.f, waiting=orders.filter(o=>o.pending).length;
  const group=(name,list)=>`<h2>${esc(name)}</h2>${list.map(i=>`<div class="row" style="align-items:center"><span class="grow">${esc(i.name)} <small>${rs(i.price)}</small></span><button class="alt" data-dec="${i.id}" aria-label="Kam karein">−</button><b>${cart[i.id]||0}</b><button data-add="${i.id}" aria-label="Add ${esc(i.name)}">+</button></div>`).join('')}`;
  const ok=orders.filter(o=>o.status==='ok');
  $('app').innerHTML=`<div class="row" style="justify-content:space-between;align-items:center"><h1>${esc(me.name)}</h1><button class="alt" id="logout">Logout</button></div>
  <div class="card" role="status"><b>${navigator.onLine?'Online':'Offline: order phone mein save honge'}</b>${waiting?`${waiting} order sync hona baqi hai. App khuli rakhein ya internet aane par dobara kholein.`:''}</div>
  <div class="card">${menu.categories.map(c=>group(c.name,c.items)).join('')}${group('Deals',menu.deals)}</div>
  <form class="card" id="order"><h2>Naya order</h2><div>${Object.keys(cart).map(id=>{const i=items()[id];return i?`<div class="row" style="align-items:center;margin-bottom:6px"><span class="grow">${cart[id]} x ${esc(i.name)} = ${rs(cart[id]*i.price)}</span><button type="button" class="del" data-remove="${id}">Delete</button></div>`:''}).join('')||'Upar se items chunein.'}</div>
    <div class="row"><label class="grow">Delivery charges<input type="number" min="0" data-f="delivery" value="${esc(form.delivery)}"></label><label class="grow">Discount<input type="number" min="0" data-f="discount" value="${esc(form.discount)}"></label></div>
    <label>Note (customer, address)<input data-f="note" maxlength="200" value="${esc(form.note)}"></label>
    <div class="big" id="total">${rs(total())}</div><button>Save Order</button></form>
  <div class="card"><h2>Mera record</h2><label>Date<input type="date" id="day" value="${day}"></label><div class="big">${rs(ok.reduce((a,o)=>a+o.total,0))}</div><div>${ok.length} orders</div>
    ${orders.map(o=>`<div class="${o.status==='ok'?'':'off'}"><b>${rs(o.total)}</b> · ${when(o)}${o.pending?' · <b>Sync baqi</b>':''}<br>${o.items.map(l=>`${l.qty} x ${esc(l.name)}`).join(', ')}</div>`).join('<hr style="width:100%">')}</div>`;
  $('logout').onclick=e=>{const b=e.currentTarget;
    if(waiting&&!b.dataset.armed){b.dataset.armed=1;b.textContent='Sync baqi hai, phir bhi logout?';return}
    F.signOut(auth)};
  $('day').onchange=e=>{day=e.target.value||today();listen();render()};
  $('order').onsubmit=save;
  if(focus)document.querySelector(`[data-f="${focus}"]`)?.focus();
}
function save(e){
  e.preventDefault();
  const l=lines(),t=total();
  if(!l.length)return toast('Kam az kam ek item chunein');
  if(t<0)return toast('Discount total se zyada hai');
  // await nahi: offline mein bhi foran save ho, sync baad mein
  F.addDoc(F.collection(db,'orders'),{staffUid:me.uid,staffName:me.name,items:l,delivery:num(form.delivery),discount:num(form.discount),note:form.note.trim(),total:t,status:'ok',createdAt:F.Timestamp.fromDate(new Date()),syncedAt:F.serverTimestamp()})
    .catch(err=>toast('Order server ne reject kar diya ('+rs(t)+'): '+nice(err)));
  cart={};form={delivery:'',discount:'',note:''};
  if(day!==today()){day=today();listen()}
  render();toast('Order save ho gaya: '+rs(t)+(navigator.onLine?'':' (internet aane par sync hoga)'));
}
document.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b||!me)return;const {add,dec,remove}=b.dataset;
  if(add)cart[add]=Math.min(99,(cart[add]||0)+1);
  else if(dec&&cart[dec]){if(!--cart[dec])delete cart[dec]}
  else if(remove)delete cart[remove];
  else return;
  render();
});
document.addEventListener('input',e=>{const k=e.target.dataset.f;if(k){form[k]=e.target.value;$('total').textContent=rs(total())}});
