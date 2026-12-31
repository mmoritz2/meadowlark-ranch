/* The page of ranches in the Build panel and in the shop: a picture of each, what it brings, its price. Rows: features/ranch.js. */
const PICS='1',esc=v=>String(v??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
export const picture=id=>'assets/textures/homes/'+id+'.webp?v='+PICS;
const CSS=`
.hmCards{display:grid;grid-template-columns:repeat(auto-fill,minmax(268px,1fr));gap:14px;margin-top:8px}
.hmCard{display:flex;flex-direction:column;border-radius:18px;overflow:hidden;background:#fffdf6;box-shadow:0 1px 0 rgba(90,66,30,.18),0 5px 16px rgba(60,44,20,.13);color:#33281b}
.hmCard.home{box-shadow:0 0 0 3px #6f9457,0 5px 16px rgba(60,44,20,.13)}
.hmPic{position:relative;aspect-ratio:16/10;background:#cfd8c4 center/cover no-repeat}.hmPic b{position:absolute;left:12px;top:12px;padding:5px 13px;border-radius:999px;background:#2f5a40;color:#fffced;font:800 14px/1.25 Nunito,system-ui,sans-serif}
.hmText{display:flex;flex-direction:column;gap:6px;padding:12px 15px 14px;flex:1}.hmText h3{margin:0;font:800 19px/1.2 Nunito,system-ui,sans-serif;text-wrap:balance}.hmText p{margin:0;font:600 14.5px/1.42 Nunito,system-ui,sans-serif;color:#5a4a36}.hmText p.hmGives{color:#3f6a35;font-weight:800}
.hmDo{display:flex;gap:8px;flex-wrap:wrap;margin-top:auto;padding-top:6px}
:root:root .hmCard .hmDo button.hmB{flex:1 1 auto;min-height:44px;padding:9px 14px!important;border-radius:13px!important;border:1px solid #c5b48f!important;background:#fff!important;color:#3a2d1c!important;font:800 15px/1.2 Nunito,system-ui,sans-serif!important;cursor:pointer;touch-action:manipulation;box-shadow:none!important}
:root:root .hmCard .hmDo button.hmB.hmFirst{background:#2f5a40!important;border-color:#2f5a40!important;color:#fffced!important}:root:root .hmCard .hmDo button.hmB:disabled{opacity:.55;cursor:default}
@media(max-width:600px){.hmCards{grid-template-columns:1fr}}`;
/** rows: the ranches; owned, home: ids; coins: what the purse holds */
export function cards({rows,owned,home,coins,price}){
 if(!document.getElementById('hmCardsCss')){const s=document.createElement('style');s.id='hmCardsCss';s.textContent=CSS;document.head.appendChild(s);}
 return '<div class="hmCards">'+rows.map(r=>{const mine=owned.includes(r.id),here=r.id===home,b=(op,t,first,off)=>'<button type="button" class="hmB'+(first?' hmFirst':'')+'" data-fx="ranch:'+op+':'+r.id+'"'+(off?' disabled':'')+'>'+t+'</button>';
  return '<article class="hmCard'+(here?' home':'')+'"><div class="hmPic" role="img" aria-label="'+esc(r.label)+'" style="background-image:url('+picture(r.id)+')">'+(here?'<b>You live here</b>':mine?'<b>Yours</b>':'')+'</div><div class="hmText"><h3>'+esc(r.label)+'</h3><p>'+esc(r.blurb)+'</p><p class="hmGives">'+r.barn.n+' stalls · '+r.pasture+' out to grass'+(r.perkText?' · '+esc(r.perkText):'')+'</p>'
   +'<div class="hmDo">'+(here?'':mine?b('home','Move in here',true):b('buy',coins>=r.price?'Buy for '+price(r.price):price(r.price-coins)+' to go',coins>=r.price,coins<r.price))+b('show','On the map')+'</div></div></article>';}).join('')+'</div>';}
