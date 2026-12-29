/* The photo albums: six pages with ten places each, and one page with everything. The pictures come out of this device's own
   drawer (store.js). An empty place says what belongs there. */
import {ALBUMS,TASKS} from './albums.mjs?v=1';
import * as store from './store.js?v=1';
import {icon} from './look.js?v=living-sky-1';
import {asFile,canShare,handOver} from './hand.js?v=1';
const esc=v=>String(v??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const CSS=`
#photoPanel .paSheet{background:linear-gradient(#fbf4e3,#f6ecd4);border:1px solid #d9c49b;border-radius:16px;padding:18px 20px 22px;box-shadow:0 10px 30px rgba(20,12,4,.35),inset 0 0 0 5px #fff9ea}
#photoPanel .paTop{display:flex;align-items:center;gap:16px;margin:0 0 12px}#photoPanel .paTop div{flex:1;min-width:0;color:#4a3826;font-size:15.500px;line-height:1.4}#photoPanel .paTop b{display:block;font-size:20px;color:#33241a}
#photoPanel.paP .paTop button{flex:none;min-height:52px;padding:0 24px;font-size:17px;display:flex;align-items:center;gap:10px}
#photoPanel .paTabs{display:flex;gap:7px;margin-bottom:12px;overflow-x:auto;scrollbar-width:none;padding:2px}#photoPanel .paTabs::-webkit-scrollbar{display:none}#photoPanel.paP .paTabs button{flex:1 0 auto;min-height:46px;padding:4px 12px;font-size:14.500px;line-height:1.15;white-space:nowrap}#photoPanel .paTabs small{display:block;font-size:12.500px;font-weight:700;opacity:.85}
#photoPanel .paGrid{display:grid;grid-template-columns:repeat(5,1fr);gap:13px}
#photoPanel .paCard{background:#fffdf8;border:1px solid #dcccae;border-radius:6px;padding:9px 9px 11px;box-shadow:0 3px 9px rgba(70,45,20,.15);display:flex;flex-direction:column;min-width:0}#photoPanel .paCard.none{background:#f7eeda;box-shadow:none;border-style:dashed;border-color:#cdb78f}
#photoPanel .paCard h4{margin:9px 2px 2px;font-size:16.500px;line-height:1.2;color:#33241a}#photoPanel .paCard p{margin:0 2px;font-size:13.500px;line-height:1.35;color:#6a553c}
#photoPanel .paEmpty{aspect-ratio:4/3;border-radius:3px;display:grid;place-items:center;background:#efe3c8;color:#b99f72}#photoPanel .paEmpty.was{color:#5b8f55;background:#e6ecd2}
:root:root #photoPanel .paCard button.paPic.paPic{all:unset!important;display:block!important;box-sizing:border-box!important;width:100%!important;aspect-ratio:4/3!important;background:#d9cdb2!important;border-radius:3px!important;overflow:hidden!important;cursor:pointer!important}
:root:root #photoPanel .paCard button.paPic.paPic:focus-visible{outline:3px solid #b8782a!important;outline-offset:2px!important}#photoPanel .paPic img{width:100%;height:100%;object-fit:cover;display:block}
#photoPanel .paView{display:flex;gap:22px;align-items:flex-start}#photoPanel .paView>img{flex:0 1 auto;min-width:0;max-width:min(68%,860px);max-height:66vh;object-fit:contain;border:9px solid #fffdf8;border-radius:5px;box-shadow:0 3px 14px rgba(70,45,20,.28)}#photoPanel .paView>div{flex:1;min-width:210px;color:#4a3826;font-size:15.500px;line-height:1.4}#photoPanel .paView h3{margin:0 0 6px;font-size:25px;color:#33241a}#photoPanel .paView ul{list-style:none;margin:10px 0;padding:0;display:flex;flex-direction:column;gap:6px}#photoPanel .paView li{padding:8px 12px;border-radius:10px;background:#f5ead0;font-weight:800;color:#4a3826}
#photoPanel.paP .paDo{display:flex;flex-direction:column;gap:9px;margin-top:16px}#photoPanel.paP .paDo button{min-height:50px;font-size:16px}
#photoPanel .paNone{padding:44px 20px;text-align:center;font-size:17px;color:#6a553c;background:#fffaf0;border:1px dashed #cdb78f;border-radius:16px}
@media(max-width:1000px){#photoPanel .paGrid{grid-template-columns:repeat(4,1fr)}}@media(max-width:760px){#photoPanel .paGrid{grid-template-columns:repeat(3,1fr)}#photoPanel .paView{flex-direction:column}#photoPanel .paView>img{max-width:100%;max-height:52vh;box-sizing:border-box}#photoPanel .paView>div{width:100%}}
@media(max-width:560px){#photoPanel .paSheet{padding:14px 12px 16px;border-radius:12px}#photoPanel .paGrid{grid-template-columns:1fr 1fr;gap:10px}#photoPanel .paTop{flex-direction:column;align-items:stretch;gap:10px}#photoPanel.paP .paTop button{justify-content:center}#photoPanel .paCard{padding:7px 7px 9px}#photoPanel .paCard h4{font-size:15.500px}}
@media(max-height:480px){#photoPanel .paSheet{padding:12px 14px 16px}#photoPanel .paTop{margin-bottom:8px}#photoPanel.paP .paTop button{min-height:46px}#photoPanel .paView{flex-direction:row;gap:16px}#photoPanel .paView>img{max-width:58%;max-height:62vh}#photoPanel .paView>div{width:auto}}
`;
export function createAlbumPage({G,kept,start}){
 let tab=ALBUMS[0].id,list=[],view=null,styled=false,fetching=null;const urls=new Map(),url=(p,k='small')=>{const n=p.id+' '+k,b=p[k]||p.small;let u=urls.get(n);if(!u&&b){u=URL.createObjectURL(b);urls.set(n,u);}return u||'';};
 const paint=()=>G.ui?.rerender?.('photoPanel'),name=p=>p.tasks?.length?TASKS.find(t=>t.id===p.tasks[0])?.name||'A picture':'A picture',when=t=>new Date(t).toLocaleDateString(undefined,{day:'numeric',month:'long',year:'numeric'});
 /** looks into the drawer; pictures that are gone give their memory back */
 const refresh=()=>fetching||=store.all().then(l=>{list=l;for(const [n,u] of urls)if(!l.some(p=>n.startsWith(p.id+' '))){URL.revokeObjectURL(u);urls.delete(n);}if(view&&!l.some(p=>p.id===view))view=null;return l;}).finally(()=>{fetching=null;});
 const pic=(p,alt)=>'<button type="button" class="paPic" data-fx="photos:see:'+esc(p.id)+'" aria-label="'+esc(alt)+', open"><img src="'+url(p)+'" alt="" loading="lazy" decoding="async"></button>';
 function render(){
  if(!styled){styled=true;const s=document.createElement('style');s.id='photoAlbumCss';s.textContent=CSS;document.head.append(s);}document.getElementById('photoPanel')?.classList.add('paP');const r=kept(),done=r.done,n=Object.keys(done).length;
  if(view){const p=list.find(p=>p.id===view);if(p)return '<div class="paSheet"><div class="paView"><img src="'+url(p,'pic')+'" alt="'+esc(name(p))+'"><div><h3>'+esc(name(p))+'</h3>'+esc(when(p.t))+(p.tasks?.length>1?'<ul>'+p.tasks.slice(1).map(t=>'<li>'+esc(TASKS.find(q=>q.id===t)?.name||'')+'</li>').join('')+'</ul>':'')+'<div class="paDo"><button type="button" data-fx="photos:back">Back to the album</button><button type="button" data-fx="photos:save">'+(canShare(asFile(p.small,p.t))?'Save or share':'Save the picture')+'</button><button type="button" data-fx="photos:drop">Take it out</button></div></div></div></div>';view=null;}
  const A=ALBUMS.find(a=>a.id===tab);
  return '<div class="paSheet"><div class="paTop"><div><b>'+(A?esc(A.about):'Everything you have taken')+'</b>'+n+' of '+TASKS.length+' found. Each new one brings 60 coins, half an album 4 gems, a whole one 10 more.</div><button type="button" data-fx="photos:go">'+icon('album',24)+'Take a picture</button></div>'
   +'<div class="paTabs">'+ALBUMS.map(a=>'<button type="button" class="tabbtn'+(a.id===tab?' on':'')+'" aria-pressed="'+(a.id===tab)+'" data-fx="photos:tab:'+a.id+'">'+esc(a.name)+'<small>'+a.tasks.filter(t=>done[t.id]).length+' of '+a.tasks.length+'</small></button>').join('')+'<button type="button" class="tabbtn'+(A?'':' on')+'" aria-pressed="'+!A+'" data-fx="photos:tab:all">All pictures<small>'+list.length+'</small></button></div>'
   +(A?'<div class="paGrid">'+A.tasks.map(t=>{const p=list.find(p=>p.tasks?.includes(t.id));return '<div class="paCard'+(p?'':' none')+'">'+(p?pic(p,t.name):'<div class="paEmpty'+(done[t.id]?' was':'')+'">'+(done[t.id]?'<svg viewBox="0 0 24 24" width="44" height="44" fill="none" stroke="currentColor" stroke-width="2.500" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.500l4.500 4.500L19 7.500"/></svg>':icon('album',40))+'</div>')+'<h4>'+esc(t.name)+'</h4><p>'+esc(p?when(p.t):done[t.id]?'Found. The picture itself is on another device.':t.hint)+'</p></div>';}).join('')+'</div>'
    :list.length?'<div class="paGrid">'+list.map(p=>'<div class="paCard">'+pic(p,name(p))+'<h4>'+esc(name(p))+'</h4><p>'+esc(when(p.t))+'</p></div>').join('')+'</div>':'<div class="paNone">Nothing here yet. Your first picture is waiting outside.</div>')+'</div>';
 }
 async function save(p){if(await handOver(asFile(p.pic||p.small,p.t))==='saved')G.toast('The picture is in your downloads.');}
 const toTab=()=>{const r=document.querySelector('#photoPanel .paTabs'),b=r?.querySelector('.on');if(b)r.scrollLeft=b.offsetLeft-r.offsetLeft-(r.clientWidth-b.offsetWidth)/2;};
 function out(p){G.ui.confirm({title:'Take this picture out?',body:'It is deleted from this device and cannot come back. What you have found stays found.',yes:'Take it out',no:'Keep it',onYes:async()=>{await store.drop(p.id);view=null;await refresh();paint();}});}
 function act(a){const [op,x]=a||[];if(op==='go')start();else if(op==='tab'){tab=x;view=null;paint();toTab();}else if(op==='see'){view=x;paint();}else if(op==='back'){view=null;paint();toTab();}else if(op==='save'||op==='drop'){const p=list.find(p=>p.id===view);if(p)op==='save'?save(p):out(p);}else open();}
 function open(k){if(k)tab=k;view=null;G.ui?.open?.('photoPanel');paint();return refresh().then(()=>{paint();toTab();});}
 return {render,open,act,refresh,get list(){return list;},get tab(){return tab;}};
}
