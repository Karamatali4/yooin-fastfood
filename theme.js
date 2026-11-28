// Sab se zyada % = background, doosra = buttons/headings, teesra = cards
function themeVars(theme){
  const [bg,accent,panel]=theme.map((t,i)=>({...t,i})).sort((a,b)=>b.pct-a.pct||a.i-b.i).map(t=>t.color);
  const lum=h=>{const c=[1,3,5].map(i=>parseInt(h.substr(i,2),16)/255).map(v=>v<=.03928?v/12.92:((v+.055)/1.055)**2.4);return .2126*c[0]+.7152*c[1]+.0722*c[2]};
  const ratio=(a,b)=>{const x=lum(a),y=lum(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05)};
  const on=h=>ratio(h,'#ffffff')>ratio(h,'#111111')?'#ffffff':'#111111';
  const readable=(c,back)=>ratio(c,back)>=3?c:on(back);
  return {'--bg':bg,'--text':on(bg),'--accent':accent,'--on-accent':on(accent),'--panel':panel,'--on-panel':on(panel),
    '--head':readable(accent,bg),'--price':readable(accent,panel),'--btn-edge':ratio(accent,panel)<1.5?on(panel):accent};
}
function applyTheme(theme,el=document.documentElement){for(const [k,v] of Object.entries(themeVars(theme)))el.style.setProperty(k,v)}
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
