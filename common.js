import * as F from './fb.js';
import config from './firebase-config.js';
import seed from './seed.js';
export {F,config};
// staff page ka login alag rehta hai, admin logout nahi hota
export const app=F.initializeApp(config,location.pathname.includes('staff')?'staff-app':'[DEFAULT]'), auth=F.getAuth(app), db=F.getFirestore(app);
export const $=id=>document.getElementById(id);
export const rs=n=>'Rs '+Number(n).toLocaleString('en-PK');
export const today=()=>new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Karachi'}).format(new Date());

const images={};
export const src=p=>!p?'':p.startsWith('img:')?(images[p]||''):p;
export async function loadImage(p){
  if(!p||!p.startsWith('img:')||images[p])return;
  const s=await F.getDoc(F.doc(db,'images',p.slice(4)));
  if(s.exists())images[p]=s.data().data;
}
export async function loadContent(){
  const s=await F.getDoc(F.doc(db,'app','content'));
  const c=s.exists()?s.data():structuredClone(seed);
  await Promise.all([c.settings.logo,c.settings.hero,...c.categories.map(x=>x.image),...c.deals.map(x=>x.image)].map(loadImage));
  return c;
}
export async function uploadImage(file,isLogo){
  if(!/^image\/(jpeg|png|webp)$/.test(file.type))throw new Error('Sirf JPG, PNG ya WEBP tasveer');
  const bmp=await createImageBitmap(file);
  let size=isLogo?400:800,data;
  do{
    const k=Math.min(1,size/Math.max(bmp.width,bmp.height)),c=document.createElement('canvas');
    c.width=Math.max(1,Math.round(bmp.width*k));c.height=Math.max(1,Math.round(bmp.height*k));
    c.getContext('2d').drawImage(bmp,0,0,c.width,c.height);
    data=c.toDataURL(isLogo?'image/png':'image/jpeg',.82);size*=.75;
  }while(data.length>250000&&size>50);
  const ref=await F.addDoc(F.collection(db,'images'),{data});
  images['img:'+ref.id]=data;return 'img:'+ref.id;
}
// Pakistan time ke din (from se to tak)
export async function loadOrders(from,to,staffUid){
  const start=new Date(from+'T00:00:00+05:00'),end=new Date(new Date(to+'T00:00:00+05:00').getTime()+864e5);
  const q=[F.where('createdAt','>=',F.Timestamp.fromDate(start)),F.where('createdAt','<',F.Timestamp.fromDate(end)),F.orderBy('createdAt','desc')];
  if(staffUid)q.unshift(F.where('staffUid','==',staffUid));
  const s=await F.getDocs(F.query(F.collection(db,'orders'),...q));
  return s.docs.map(d=>({id:d.id,...d.data()}));
}
export const when=o=>o.createdAt?o.createdAt.toDate().toLocaleString('en-PK',{timeZone:'Asia/Karachi',day:'numeric',month:'short',hour:'numeric',minute:'2-digit'}):'';
export function nice(e){
  const m={'auth/invalid-credential':'Email ya password ghalat hai','auth/email-already-in-use':'Ye email pehle se istemal mein hai',
  'auth/weak-password':'Password kam az kam 6 huroof ka ho','auth/invalid-email':'Email sahi likhein','auth/too-many-requests':'Bohat zyada koshishein. Baad mein try karein.',
  'auth/invalid-verification-code':'SMS code ghalat hai','auth/operation-not-allowed':'Firebase console mein ye sign-in method enable karein',
  'auth/billing-not-enabled':'SMS ke liye Firebase Blaze plan zaroori hai','auth/requires-recent-login':'Logout karke dobara login karein',
  'permission-denied':'Ijazat nahi hai'};
  return m[e.code]||e.message;
}
