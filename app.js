import {$,rs,src,watchContent} from './common.js';
let S=null, ITEM={}, full='', cart={};
try{cart=JSON.parse(localStorage.getItem('yooin-cart'))||{}}catch(e){}
const store=()=>{try{localStorage.setItem('yooin-cart',JSON.stringify(cart))}catch(e){}};
const entries=()=>Object.entries(cart).filter(([k,q])=>ITEM[k]&&q>0);
const total=()=>entries().reduce((a,[k,q])=>a+ITEM[k].price*q,0);

const area=()=>$('area').value;
// sirf listed delivery areas par charges lagte hain; pickup aur doosre area par nahi
const fee=t=>{
  if(!t||area().startsWith('Pickup')||area().includes('Other area'))return 0;
  const applies=S.feeRule==='all'||(S.feeRule==='above'?t>=S.freeMin:t<S.freeMin);
  return applies?S.deliveryFee:0;
};
let pin=null, locRun=0;
const mapLink=()=>`https://maps.google.com/?q=${pin.lat},${pin.lng}`;
function setPin(p,note){
  pin=p;
  $('locactions').hidden=!p;
  if(p)$('locview').href=mapLink();
  $('locstatus').textContent=note;
  $('locate').textContent=p?'📍 Update my pin location':'📍 Add my pin location';
  $('send').hidden=true;
}
function locate(){
  if(!navigator.geolocation)return setPin(null,'This browser cannot share location. Please write your full address.');
  const run=++locRun;
  $('locate').disabled=true;$('locstatus').textContent='Getting your location…';
  navigator.geolocation.getCurrentPosition(g=>{
    $('locate').disabled=false;if(run!==locRun)return;
    const m=Math.round(g.coords.accuracy);
    setPin({lat:g.coords.latitude.toFixed(6),lng:g.coords.longitude.toFixed(6)},
      `Pin added (accurate to about ${m} m).`+(m>100?' This is not very precise. Turn on GPS and update it.':''));
  },e=>{
    $('locate').disabled=false;if(run!==locRun)return;
    setPin(pin,e.code===1?'Location permission is blocked. Allow it in your browser settings, or just write your address.':'Could not get your location. Turn on GPS and try again.');
  },{enableHighAccuracy:true,timeout:15000,maximumAge:0});
}
function show(DATA){
const {settings,categories:CATS,deals:DEALS}=DATA;
S=settings;
applyTheme(S.theme);
ITEM={};[...CATS.flatMap(c=>c.items),...DEALS].forEach(i=>ITEM[i.id]=i);
const areas=S.areas.split(',').map(x=>x.trim()).filter(Boolean);
full=`${S.name1} ${S.name2}`.trim();
document.title=full+' '+S.subtitle;
const where=areas.join(' & ');
const free=!areas.length?'':!S.deliveryFee?`Free delivery in ${where}`:
  S.feeRule==='all'?`Delivery in ${where}: Rs ${S.deliveryFee}`:
  S.feeRule==='above'?`Delivery in ${where}: Rs ${S.deliveryFee} on orders of Rs ${S.freeMin} or more`:
  `Free delivery in ${where} on orders of Rs ${S.freeMin} or more, otherwise Rs ${S.deliveryFee}`;
$('logo').src=src(S.logo)||'assets/logo.png';$('logo').alt=full;
$('heroimg').hidden=!src(S.hero);if(src(S.hero))$('heroimg').src=src(S.hero);
for(const k of ['subtitle','tagline','address'])$(k).textContent=S[k];
$('slogan').textContent=[S.slogan,free].filter(Boolean).join(' · ');
$('phoneText').textContent=$('callNum').textContent=S.phone;
$('call').href='tel:'+S.phone;$('copyPhone').dataset.copy=S.phone;
$('maps').href='https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(S.address);
$('freeText').textContent=free||'Call to ask about delivery.';$('foot').textContent=full+' '+S.subtitle;
const chosen=$('area').value;
$('area').innerHTML=[...areas.map(x=>'Delivery: '+x),'Delivery: Other area','Pickup from shop'].map(x=>`<option>${esc(x)}</option>`).join('');
$('navlinks').innerHTML=CATS.map(c=>`<a href="#cat-${c.id}">${esc(c.name)}</a>`).join('')+'<a href="#deals">Deals</a><a href="#contact">Contact</a>';
const pic=(p,alt)=>src(p)?`<img src="${esc(src(p))}" alt="${esc(alt)}">`:'';
$('menu').innerHTML=CATS.map(c=>`<section id="cat-${c.id}"><h2>${esc(c.name)}</h2><div class="${c.image?'cat':''}">${pic(c.image,c.name)}<div class="list">${c.items.map(i=>`<div class="item"><b>${esc(i.name)}</b><span class="price">${rs(i.price)}</span><button class="add" data-add="${i.id}" aria-label="Add ${esc(i.name)}">Add</button></div>`).join('')}</div></div></section>`).join('');
$('dealGrid').innerHTML=DEALS.map(d=>`<article class="deal">${pic(d.image,d.name)}<div><h3>${esc(d.name)}</h3><ul>${d.includes.map(x=>`<li>${esc(x)}</li>`).join('')}</ul><span class="price">${rs(d.price)}</span><button data-add="${d.id}">Add to Cart</button></div></article>`).join('');
if([...$('area').options].some(o=>o.value===chosen))$('area').value=chosen;
render();
if(window.__splashDone)window.__splashDone();
}
function render(){
  if(!S)return;
  const e=entries(), t=total();
  $('open').textContent=`Cart (${e.reduce((a,x)=>a+x[1],0)})`+(t?' · '+rs(t):'');
  $('lines').innerHTML=e.length?e.map(([n,q])=>`<div class="item"><b>${esc(ITEM[n].name)}<br><span class="price">${rs(ITEM[n].price*q)}</span></b><div class="qty"><button class="ghost" data-dec="${n}" aria-label="Remove one">−</button>${q}<button class="ghost" data-add="${n}" aria-label="Add one">+</button></div><button class="del" data-remove="${n}" aria-label="Delete ${esc(ITEM[n].name)}">Delete</button></div>`).join(''):'<p>Your cart is empty. Add something from the menu.</p>';
  $('clear').hidden=!e.length;
  const a=area(), d=fee(t), other=a.includes('Other area'), pickup=a.startsWith('Pickup');
  $('subtotal').textContent=rs(t);
  $('fee').textContent=other?'Confirm by phone':rs(d);
  $('total').textContent=rs(t+d);
  $('locbox').hidden=pickup;
  $('deliv').textContent=pickup?'Pickup from '+S.address:other?'Please call to confirm delivery and charges for your area.':!t?'Add items to see delivery charges.':d?`Rs ${d} delivery charges added.`+(S.feeRule==='below'?` Add ${rs(S.freeMin-t)} more for free delivery.`:''):'Free delivery on this order.';
  $('send').hidden=true;
  store();
}
function copy(text,btn,fallback){const old=btn.textContent;const done=m=>{btn.textContent=m;setTimeout(()=>btn.textContent=old,2000)};
  const fail=()=>{if(fallback){fallback.focus();fallback.select()}done('Select and copy the text')};
  try{navigator.clipboard.writeText(text).then(()=>done('Copied'),fail)}catch(e){fail()}}
document.addEventListener('click',ev=>{
  const b=ev.target.closest('button');if(!b)return;const {add,dec,remove,copy:c}=b.dataset;
  if(add){cart[add]=(cart[add]||0)+1;render();if(!b.closest('.drawer')){if(b.textContent!=='Added'){const o=b.textContent;b.textContent='Added';setTimeout(()=>b.textContent=o,900)}}}
  if(dec){if(--cart[dec]<1)delete cart[dec];render()}
  if(remove){delete cart[remove];render()}
  if(c)copy(c,b);
});
$('clear').onclick=e=>{const b=e.currentTarget;
  if(b.dataset.armed){delete b.dataset.armed;b.textContent='Clear cart';cart={};return render()}
  b.dataset.armed=1;b.textContent='Tap again to clear';setTimeout(()=>{delete b.dataset.armed;b.textContent='Clear cart'},3000);
};
const drawer=v=>{$('shade').hidden=!v;document.documentElement.style.overflow=v?'hidden':'';(v?$('close'):$('open')).focus()};
$('open').onclick=()=>drawer(true);$('close').onclick=()=>drawer(false);
$('shade').onclick=e=>{if(e.target===$('shade'))drawer(false)};
addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('shade').hidden)drawer(false)});
$('form').oninput=render;
$('locate').onclick=locate;
$('locremove').onclick=()=>{locRun++;$('locate').disabled=false;setPin(null,'Pin removed.')};
$('form').onsubmit=e=>{
  e.preventDefault();
  if(!S)return;
  const n=$('name').value.trim(),p=$('phone').value.trim(),a=$('addr').value.trim(),area=$('area').value;
  const err=!entries().length?'Add at least one item first.':!n?'Enter your name.':p.replace(/\D/g,'').length<10?'Enter a valid mobile number.':!area.startsWith('Pickup')&&!a?'Enter your delivery address.':'';
  $('err').textContent=err;if(err)return;
  const other=area.includes('Other area'),pickup=area.startsWith('Pickup');
  const msg=[`Assalam o Alaikum, ${full} order:`,...entries().map(([k,q])=>`${q} x ${ITEM[k].name} = ${rs(ITEM[k].price*q)}`),'Items: '+rs(total()),other?'Delivery charges: to be confirmed':pickup?'':'Delivery charges: '+rs(fee(total())),'Total: '+rs(total()+fee(total()))+(other?' + delivery':''),'Name: '+n,'Mobile: '+p,area,a&&!pickup?'Address: '+a:'',pin&&!pickup?'Pin location: '+mapLink():''].filter(Boolean).join('\n');
  $('out').value=msg;$('wa').href=`https://wa.me/${S.whatsapp}?text=`+encodeURIComponent(msg);$('send').hidden=false;$('send').scrollIntoView({block:'nearest'});
};
$('copyOrder').onclick=e=>copy($('out').value,e.currentTarget,$('out'));
const net=()=>$('offline').hidden=navigator.onLine;
addEventListener('online',net);addEventListener('offline',net);net();
watchContent(show,()=>{if(window.__splashDone)window.__splashDone();$('menu').innerHTML='<p>Menu could not load. Connect to the internet once, then it will also work offline.</p>'});
