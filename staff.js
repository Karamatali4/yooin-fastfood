import {F,auth,db,$,rs,today,loadContent,loadOrders,when,nice} from './common.js';
let me=null, menu=null, cart={}, orders=[], day=today(), timer, form={delivery:'',discount:'',note:''};
function toast(m){$('msg').textContent=m;$('msg').hidden=false;clearTimeout(timer);timer=setTimeout(()=>$('msg').hidden=true,5000)}

F.onAuthStateChanged(auth,async user=>{
  cart={};
  if(!user)return login();
  try{
    const s=await F.getDoc(F.doc(db,'staff',user.uid));
    if(!s.exists()||!s.data().active){await F.signOut(auth);return toast('Ye employee account active nahi hai')}
    me={uid:user.uid,name:s.data().name};menu=await loadContent();orders=await loadOrders(day,day,me.uid);render();
  }catch(e){$('app').textContent=nice(e)}
});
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
  const group=(name,list)=>`<h2>${esc(name)}</h2>${list.map(i=>`<div class="row" style="align-items:center"><span class="grow">${esc(i.name)} <small>${rs(i.price)}</small></span><button class="alt" data-dec="${i.id}" aria-label="Kam karein">−</button><b>${cart[i.id]||0}</b><button data-add="${i.id}" aria-label="Add ${esc(i.name)}">+</button></div>`).join('')}`;
  const ok=orders.filter(o=>o.status==='ok');
  $('app').innerHTML=`<div class="row" style="justify-content:space-between;align-items:center"><h1>${esc(me.name)}</h1><button class="alt" id="logout">Logout</button></div>
  <div class="card">${menu.categories.map(c=>group(c.name,c.items)).join('')}${group('Deals',menu.deals)}</div>
  <form class="card" id="order"><h2>Naya order</h2><div>${lines().map(l=>`${l.qty} x ${esc(l.name)} = ${rs(l.qty*l.price)}`).join('<br>')||'Upar se items chunein.'}</div>
    <div class="row"><label class="grow">Delivery charges<input type="number" min="0" data-f="delivery" value="${esc(form.delivery)}"></label><label class="grow">Discount<input type="number" min="0" data-f="discount" value="${esc(form.discount)}"></label></div>
    <label>Note (customer, address)<input data-f="note" maxlength="200" value="${esc(form.note)}"></label>
    <div class="big" id="total">${rs(total())}</div><button>Save Order</button></form>
  <div class="card"><h2>Mera record</h2><label>Date<input type="date" id="day" value="${day}"></label><div class="big">${rs(ok.reduce((a,o)=>a+o.total,0))}</div><div>${ok.length} orders</div>
    ${orders.map(o=>`<div class="${o.status==='ok'?'':'off'}"><b>${rs(o.total)}</b> · ${when(o)}<br>${o.items.map(l=>`${l.qty} x ${esc(l.name)}`).join(', ')}</div>`).join('<hr style="width:100%">')}</div>`;
  $('logout').onclick=()=>F.signOut(auth);
  $('day').onchange=async e=>{day=e.target.value||today();try{orders=await loadOrders(day,day,me.uid);render()}catch(err){toast(nice(err))}};
  $('order').onsubmit=save;
}
async function save(e){
  e.preventDefault();
  const l=lines(),t=total(),btn=e.target.querySelector('button');
  if(!l.length)return toast('Kam az kam ek item chunein');
  if(t<0)return toast('Discount total se zyada hai');
  btn.disabled=true;
  try{
    await F.addDoc(F.collection(db,'orders'),{staffUid:me.uid,staffName:me.name,items:l,delivery:num(form.delivery),discount:num(form.discount),note:form.note.trim(),total:t,status:'ok',createdAt:F.serverTimestamp()});
  }catch(err){btn.disabled=false;return toast(nice(err))}
  cart={};form={delivery:'',discount:'',note:''};day=today();render();toast('Order save ho gaya: '+rs(t));
  try{orders=await loadOrders(day,day,me.uid);render()}catch(err){toast(nice(err))}
}
document.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b||!me)return;const {add,dec}=b.dataset;
  if(add)cart[add]=Math.min(99,(cart[add]||0)+1);
  else if(dec&&cart[dec]){if(!--cart[dec])delete cart[dec]}
  else return;
  render();
});
document.addEventListener('input',e=>{const k=e.target.dataset.f;if(k){form[k]=e.target.value;$('total').textContent=rs(total())}});
