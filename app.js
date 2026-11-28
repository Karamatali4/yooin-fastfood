import {$,rs,src,loadContent} from './common.js';
loadContent().then(start).catch(e=>{console.error(e);$('menu').innerHTML='<p>Menu load nahi hua. Page refresh karein.</p>'});
function start(DATA){
const {settings:S,categories:CATS,deals:DEALS}=DATA;
applyTheme(S.theme);
const ITEM={};[...CATS.flatMap(c=>c.items),...DEALS].forEach(i=>ITEM[i.id]=i);
const areas=S.areas.split(',').map(x=>x.trim()).filter(Boolean);
const full=`${S.name1} ${S.name2}`.trim();
document.title=full+' '+S.subtitle;
const free=areas.length?`Free delivery in ${areas.join(' & ')} on orders of Rs ${S.freeMin} or more`:'';
$('brand').innerHTML=`${esc(S.name1)} <span>${esc(S.name2)}</span>`;
if(S.logo){$('logo').src=src(S.logo);$('logo').alt=full;$('logo').hidden=false;$('brand').hidden=true}
if(S.hero)$('heroimg').src=src(S.hero);else $('heroimg').hidden=true;
for(const k of ['subtitle','tagline','address'])$(k).textContent=S[k];
$('slogan').textContent=[S.slogan,free].filter(Boolean).join(' · ');
$('phoneText').textContent=$('callNum').textContent=S.phone;
$('call').href='tel:'+S.phone;$('copyPhone').dataset.copy=S.phone;
$('maps').href='https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(S.address);
$('freeText').textContent=free||'Call to ask about delivery.';$('foot').textContent=full+' '+S.subtitle;
$('area').innerHTML=[...areas.map(x=>'Delivery: '+x),'Delivery: Other area','Pickup from shop'].map(x=>`<option>${esc(x)}</option>`).join('');
$('navlinks').innerHTML=CATS.map(c=>`<a href="#cat-${c.id}">${esc(c.name)}</a>`).join('')+'<a href="#deals">Deals</a><a href="#contact">Contact</a>';
const pic=(p,alt)=>src(p)?`<img src="${esc(src(p))}" alt="${esc(alt)}">`:'';
$('menu').innerHTML=CATS.map(c=>`<section id="cat-${c.id}"><h2>${esc(c.name)}</h2><div class="${c.image?'cat':''}">${pic(c.image,c.name)}<div class="list">${c.items.map(i=>`<div class="item"><b>${esc(i.name)}</b><span class="price">${rs(i.price)}</span><button class="add" data-add="${i.id}" aria-label="Add ${esc(i.name)}">Add</button></div>`).join('')}</div></div></section>`).join('');
$('dealGrid').innerHTML=DEALS.map(d=>`<article class="deal">${pic(d.image,d.name)}<div><h3>${esc(d.name)}</h3><ul>${d.includes.map(x=>`<li>${esc(x)}</li>`).join('')}</ul><span class="price">${rs(d.price)}</span><button data-add="${d.id}">Add to Cart</button></div></article>`).join('');
let cart={};
try{const s=JSON.parse(localStorage.getItem('yooin-cart'))||{};for(const k in s)if(ITEM[k]&&s[k]>0)cart[k]=s[k]}catch(e){}
const total=()=>Object.entries(cart).reduce((a,[n,q])=>a+ITEM[n].price*q,0);
function render(){
  const e=Object.entries(cart), t=total();
  $('open').textContent=`Cart (${e.reduce((a,x)=>a+x[1],0)})`+(t?' · '+rs(t):'');
  $('lines').innerHTML=e.length?e.map(([n,q])=>`<div class="item"><b>${esc(ITEM[n].name)}<br><span class="price">${rs(ITEM[n].price*q)}</span></b><div class="qty"><button class="ghost" data-dec="${n}" aria-label="Remove one">−</button>${q}<button class="ghost" data-add="${n}" aria-label="Add one">+</button></div></div>`).join(''):'<p>Your cart is empty. Add something from the menu.</p>';
  $('total').textContent=rs(t);
  const a=$('area').value;
  $('deliv').textContent=a.startsWith('Pickup')?'Pickup from '+S.address:a.includes('Other area')?'Please call to confirm delivery and charges for your area.':t>=S.freeMin?'Your order qualifies for free delivery.':`Add ${rs(S.freeMin-t)} more for free delivery. Call to confirm charges for smaller orders.`;
  $('send').hidden=true;
  try{localStorage.setItem('yooin-cart',JSON.stringify(cart))}catch(e){}
}
function copy(text,btn,fallback){const old=btn.textContent;const done=m=>{btn.textContent=m;setTimeout(()=>btn.textContent=old,2000)};
  const fail=()=>{if(fallback){fallback.focus();fallback.select()}done('Select and copy the text')};
  try{navigator.clipboard.writeText(text).then(()=>done('Copied'),fail)}catch(e){fail()}}
document.addEventListener('click',ev=>{
  const b=ev.target.closest('button');if(!b)return;const {add,dec,copy:c}=b.dataset;
  if(add){cart[add]=(cart[add]||0)+1;render();if(!b.closest('.drawer')){const o=b.textContent;if(o!=='Added'){b.textContent='Added';setTimeout(()=>b.textContent=o,900)}}}
  if(dec){if(--cart[dec]<1)delete cart[dec];render()}
  if(c)copy(c,b);
});
const show=v=>{$('shade').hidden=!v;document.documentElement.style.overflow=v?'hidden':'';(v?$('close'):$('open')).focus()};
$('open').onclick=()=>show(true);$('close').onclick=()=>show(false);
$('shade').onclick=e=>{if(e.target===$('shade'))show(false)};
addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('shade').hidden)show(false)});
$('form').oninput=render;
$('form').onsubmit=e=>{
  e.preventDefault();
  const n=$('name').value.trim(),p=$('phone').value.trim(),a=$('addr').value.trim(),area=$('area').value;
  const err=!Object.keys(cart).length?'Add at least one item first.':!n?'Enter your name.':p.replace(/\D/g,'').length<10?'Enter a valid mobile number.':!area.startsWith('Pickup')&&!a?'Enter your delivery address.':'';
  $('err').textContent=err;if(err)return;
  const msg=[`Assalam o Alaikum, ${full} order:`,...Object.entries(cart).map(([k,q])=>`${q} x ${ITEM[k].name} = ${rs(ITEM[k].price*q)}`),'Total: '+rs(total()),'Name: '+n,'Mobile: '+p,area,a?'Address: '+a:''].filter(Boolean).join('\n');
  $('out').value=msg;$('wa').href=`https://wa.me/${S.whatsapp}?text=`+encodeURIComponent(msg);$('send').hidden=false;$('send').scrollIntoView({block:'nearest'});
};
$('copyOrder').onclick=e=>copy($('out').value,e.currentTarget,$('out'));
render();
}
