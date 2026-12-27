/* Feast days: one page in the menu with every feast of the ranch year, its picture, when it is, and the way in.
   Each feast brings its own card (G.feasts.push({...})); the page only lays them out. */
const esc=v=>String(v).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const CSS=`
#feastPanel .fdGrid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,300px),1fr));gap:16px;margin:4px 0 2px}
#feastPanel .fdCard{display:flex;flex-direction:column;background:#fffaf0;border:1px solid #dcccae;border-radius:16px;overflow:hidden;box-shadow:0 2px 8px rgba(70,45,20,.12)}
#feastPanel .fdPic{position:relative;aspect-ratio:16/9;background:#cdbd9c}
#feastPanel .fdPic img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;display:block}
#feastPanel .fdWhen{position:absolute;left:10px;bottom:10px;padding:5px 11px;border-radius:999px;background:rgba(38,26,16,.82);color:#fff7e6;font-size:13px;font-weight:700}
#feastPanel .fdCard.on .fdWhen{background:#a8322a;color:#fff}
#feastPanel .fdText{display:flex;flex-direction:column;gap:8px;padding:14px 16px 16px;flex:1}
#feastPanel .fdText b{font-size:20px;color:#33241a}
#feastPanel .fdText p{margin:0;font-size:15px;line-height:1.45;color:#5a4634;flex:1}
#feastPanel .fdText button{align-self:flex-start;min-height:44px;padding:0 20px;font-size:15px}
#feastPanel .fdNote{font-size:14px;font-weight:700;color:#6b5540;min-height:44px;display:flex;align-items:center}
@media (max-height:480px){#feastPanel .fdGrid{grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}#feastPanel .fdPic{aspect-ratio:5/2}#feastPanel .fdText{gap:5px;padding:10px 14px 12px}#feastPanel .fdText p{font-size:14px;line-height:1.35}}
`;
export function installFeastsPage(G){
 let styled=false;
 const cards=()=>(G.feasts||[]).map(f=>({...f,...f.now()})).sort((a,b)=>(b.on?1:0)-(a.on?1:0));
 const card=f=>'<div class="fdCard'+(f.on?' on':'')+'"><div class="fdPic"'+(f.open?' data-fx="'+f.open+'" style="cursor:pointer"':'')+'><img src="'+f.picture+'" alt="" loading="lazy" decoding="async"><span class="fdWhen">'+esc(f.when)+'</span></div><div class="fdText"><b>'+esc(f.title)+'</b><p>'+esc(f.text)+'</p>'
  +(f.open?'<button data-fx="'+f.open+'"'+(f.on||f.main?' class="claimBtn"':'')+'>'+esc(f.button)+'</button>':'<div class="fdNote">'+esc(f.note)+'</div>')+'</div></div>';
 G.ui?.panel?.({id:'feastPanel',title:'Feast days',render(){
  if(!styled){styled=true;const s=document.createElement('style');s.textContent=CSS;document.head.append(s);}
  return '<div class="fdGrid">'+cards().map(card).join('')+'</div>';}});
 G.ui?.action?.('feasts',()=>open());
 function open(){G.ui?.open?.('feastPanel');G.ui?.rerender?.('feastPanel');}
 G.openFeasts=open;
}
