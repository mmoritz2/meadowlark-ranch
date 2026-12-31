/* The page of the flying school: eight pictures from our own valley, six from above the clouds, the feathers you have beside each. */
import {COURSES} from '../air-school-courses.mjs?v=sky-flights-1';
import {GRADES,feathersOf} from '../air-school-rules.mjs?v=sky-flights-1';
import {ribbonColour,featherSvg} from './feathers.mjs?v=air-school-1';
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function createPage(G,{why,start,sky=[],ready=()=>true}){
 const style=document.createElement('style');style.textContent=`
 #airSchoolPanel{position:fixed!important;inset:0!important;transform:none!important;width:100%!important;height:100%!important;max-width:none!important;max-height:none!important;padding:0!important;border:0!important;border-radius:0!important;box-sizing:border-box;z-index:13!important;overflow:auto!important;background:linear-gradient(180deg,#dfeaf0,#f7f2e4 46%)!important;color:#26382f!important;display:none;font-family:inherit}
 #airSchoolPanel *{box-sizing:border-box}#airSchoolPanel>.mk-x{display:none!important}
 .as-shell{width:min(1180px,100%);margin:auto;padding:26px 32px 40px}.as-top{display:flex;justify-content:space-between;align-items:flex-start;gap:16px}.as-top h1{margin:0;font-size:clamp(28px,3.6vw,42px);letter-spacing:-.02em;line-height:1.1}.as-top p{margin:8px 0 0;font-size:17px;line-height:1.45;color:#4d6358;max-width:640px}
 #airSchoolPanel button{min-height:44px;padding:9px 15px;border-radius:12px;border:1px solid #c5bc9b;background:#fffdf6;color:#2b4a3c;font:750 15px/1.2 inherit;font-family:inherit;cursor:pointer}#airSchoolPanel button:focus-visible{outline:3px solid #d49f3f;outline-offset:3px}#airSchoolPanel button:disabled{opacity:.55;cursor:default}
 .as-grades{display:flex;gap:8px;margin:18px 0 16px;flex-wrap:wrap}#airSchoolPanel .as-grades button[aria-pressed=true]{background:#2e5f78;border-color:#2e5f78;color:#fffdf2}.as-grades i{display:inline-block;width:12px;height:18px;border-radius:2px 2px 6px 6px;margin-right:8px;vertical-align:-3px;border:1.5px solid #9c8350;box-sizing:border-box}
 .as-shell>h2{margin:30px 0 4px;font-size:26px;letter-spacing:-.01em;line-height:1.15}.as-shell>h2+p{margin:0 0 14px;font-size:16px;line-height:1.45;color:#4d6358}
 .as-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(258px,1fr));gap:16px}.as-card{display:flex;flex-direction:column;border-radius:18px;overflow:hidden;background:#fffdf6;box-shadow:0 6px 24px #1f33421c}.as-pic{position:relative;aspect-ratio:16/10;background:linear-gradient(180deg,#a9c6d8,#e9e6d2 70%,#b9c39b)}.as-pic img{width:100%;height:100%;object-fit:cover;display:block}
 .as-copy{padding:13px 16px 16px;display:flex;flex-direction:column;gap:6px;flex:1}.as-copy h2{margin:0;font-size:20px;line-height:1.2}.as-copy small{font-size:14px;color:#64786c;font-weight:650}.as-copy p{margin:0;font-size:16px;line-height:1.4;flex:1;color:#3f564a}.as-row{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-top:4px}.as-row span{display:flex;gap:4px}.as-row svg{width:25px;height:31px}.as-row button{background:#275b43!important;border-color:#275b43!important;color:#fffced!important;padding:9px 22px!important}.as-why{font-size:15px!important;color:#7a5a2c!important;font-weight:650}
 @media(max-width:620px){.as-shell{padding:16px 14px 28px}.as-top p{font-size:16px}}
 @media(max-height:500px){.as-shell{padding:14px 20px 24px}.as-grades{margin:12px 0}}
 `;document.head.appendChild(style);
 let grade='easy';
 function render(){const s=G.save.fresh()||{};
  return '<div class="as-shell"><div class="as-top"><div><h1>Flying school</h1><p>Rings of light over our own valley. Fly slowly, look around, and land softly. There is no clock.</p></div><button data-fx="airschool:close">Back to riding</button></div>'
   +'<div class="as-grades" role="group" aria-label="How hard">'+GRADES.map(g=>'<button data-fx="airschool:grade:'+g.id+'" aria-pressed="'+(g.id===grade)+'"><i style="background:'+ribbonColour(g.ribbon)+'"></i>'+g.label+'</button>').join('')+'</div>'
   +cards(COURSES,'air-school-2')
   +(sky.length?'<h2 id="asSky">Above the clouds</h2><p>Six flights from island to island. The clouds carry you like water.</p>'+cards(sky,1):'')+'</div>';
  function cards(list,v){return '<div class="as-grid">'+list.map(c=>{const n=feathersOf(s,c.id,grade),no=why(c.id);return '<article class="as-card"><div class="as-pic"><img src="'+new URL('./pictures/'+c.id+'.webp?v='+v,import.meta.url).href+'" alt="" onerror="this.remove()" loading="lazy" decoding="async"></div><div class="as-copy"><h2>'+esc(c.name)+'</h2><small>'+esc(c.place)+'</small><p>'+esc(c.idea)+'</p>'+(no?'<p class="as-why">'+esc(no)+'</p>':'')+'<div class="as-row"><span role="img" aria-label="'+n+' of 3 feathers">'+[0,1,2].map(i=>featherSvg(i<n)).join('')+'</span><button data-fx="airschool:fly:'+c.id+'"'+(no?' disabled':'')+' aria-label="Fly '+esc(c.name)+'">Fly</button></div></div></article>';}).join('')+'</div>';}
 }
 G.ui.panel({id:'airSchoolPanel',title:'Flying school',render});
 const panel=document.getElementById('airSchoolPanel');panel.setAttribute('role','dialog');panel.setAttribute('aria-label','Flying school');panel.setAttribute('aria-modal','true');
 const isOpen=()=>panel.style.display!=='none'&&panel.style.display!=='';G.seFrame?.screens.add(isOpen);new MutationObserver(()=>G.seFrame?.settle()).observe(panel,{attributes:true,attributeFilter:['style']});
 const shut=()=>{G.hidePanels();G.seFrame?.settle();};
 G.ui.action('airschool',([a,b])=>{if(a==='close')shut();else if(a==='grade'){grade=b;G.ui.rerender('airSchoolPanel');}else if(a==='fly'){if(start(b,grade))shut();}});
 return{open(part){if(!ready())return false;G.hidePanels();G.ui.open('airSchoolPanel');G.seFrame?.settle();panel.scrollTop=0;if(part==='sky')requestAnimationFrame(()=>{const h=panel.querySelector('#asSky');if(h)panel.scrollTop+=h.getBoundingClientRect().top-24;});return true;},isOpen,get grade(){return grade;},set grade(g){grade=g;}};
}
