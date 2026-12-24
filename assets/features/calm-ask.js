/* ============================================================================================
   One calm question — before gems are spent, and before a big change to the ranch.
   ============================================================================================
   A window of our own with two large buttons. "Not now" is always there and changes nothing, and it
   is the button that is ready when the window opens, so a key pressed by mistake never spends.
     G.ask({title,text,yes,no,onYes,onNo})
     G.ui.confirm({title,body,yes,onYes,onNo})   every question the game used to ask with the browser's own bare window
     G.askGems(price,what,onYes)   asks only when there are enough gems; with too few the place itself
                                   says so in its own words, as it always did. A price of nothing asks nothing. */
export const id='calm-ask';
export const gemText=(have,price,what)=>({title:'Spend '+price+' gem'+(price===1?'':'s')+'?',
 text:what+' for '+price+' gem'+(price===1?'':'s')+'. You have '+have+', so '+(have-price)+' will be left.'});

export function install(G){
 const css=document.createElement('style');css.textContent='#calmAsk{position:fixed;inset:0;z-index:2147482000;display:none;align-items:center;justify-content:center;background:rgba(38,28,18,.5);padding:16px}#calmAsk.on{display:flex}'
  +'#calmAsk .caBox{box-sizing:border-box;width:min(460px,100%);max-height:calc(100dvh - 32px);overflow:auto;border-radius:20px;padding:22px 22px 18px;background:#fff8ea;color:#4a3526;box-shadow:0 14px 40px rgba(38,28,18,.4);text-align:center}'
  +'#calmAsk h2{margin:0 0 8px;font-size:21px;line-height:1.25;color:#4a3526}#calmAsk p{margin:0 0 16px;font-size:16px;line-height:1.5}#calmAsk .caRow{display:flex;flex-wrap:wrap;gap:10px;justify-content:center}'
  +'#calmAsk button{min-height:50px;min-width:130px;flex:1 1 130px;padding:8px 18px;border-radius:14px;font-size:16px;font-weight:800;cursor:pointer}#calmAsk .caYes{background:#4f8a3a;color:#fff;border:2px solid #3f7330}#calmAsk .caNo{background:#f1e2c4;color:#4a3526;border:2px solid #cdb68c}'
  +'#calmAsk button:focus-visible{outline:4px solid #e0a63a;outline-offset:2px}';
 document.head.appendChild(css);
 const box=document.createElement('div');box.id='calmAsk';
 box.innerHTML='<div class="caBox" role="alertdialog" aria-modal="true" aria-labelledby="caTitle" aria-describedby="caText"><h2 id="caTitle"></h2><p id="caText"></p><div class="caRow"><button type="button" class="caNo"></button><button type="button" class="caYes"></button></div></div>';
 document.body.appendChild(box);
 const at=q=>box.querySelector(q);let then=null,other=null,before=null,turned=-1e9;   // turned: when the question last opened or closed
 const isOpen=()=>box.classList.contains('on');
 function close(yes){if(!isOpen())return;const f=yes?then:other;then=other=null;turned=performance.now();box.classList.remove('on');G.riding?.lock?.('calm-ask',false);try{before?.focus?.({preventScroll:true});}catch(e){}before=null;f?.();}
 G.ask=({title,text,yes='Yes, please',no='Not now',onYes,onNo})=>{
  if(isOpen())close(false);before=document.activeElement;then=onYes;other=onNo;at('#caTitle').textContent=title;at('#caText').textContent=text;at('.caYes').textContent=yes;at('.caNo').textContent=no;
  G.riding?.releaseAll?.();G.riding?.lock?.('calm-ask',true);turned=performance.now();box.classList.add('on');at('.caNo').focus({preventScroll:true});
 };
 G.askGems=(price,what,onYes)=>{const have=Math.floor(G.save.fresh()?.gems||0);if(!(price>0)||have<price){onYes();return;}G.ask({...gemText(have,price,what),onYes});};
 box.addEventListener('click',e=>{if(e.target===box||e.target.closest('.caNo'))close(false);else if(e.target.closest('.caYes'))close(true);});
 // The second half of a double press belongs to the first: on the price it is no answer yet, and on an answer it does
 // not press what lies under the question.
 window.addEventListener('click',e=>{if(e.detail>1&&performance.now()-turned<600){e.stopImmediatePropagation();e.preventDefault();}},true);
 // while the question is open no key reaches the ride underneath
 window.addEventListener('keydown',e=>{
  if(!isOpen()||document.getElementById?.('askFirst'))return;e.stopImmediatePropagation();   // the safe chat's card lies on top and hears its own keys
  if(e.key==='Escape'){e.preventDefault();close(false);}
  else if(['Tab','ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();(document.activeElement===at('.caNo')?at('.caYes'):at('.caNo')).focus();}
  else if(!['Enter',' '].includes(e.key))e.preventDefault();
 },true);
 if(G.ui)G.ui.confirm=o=>G.ask({title:o.title||'Are you sure?',text:o.body||'',yes:o.yes,no:o.no,onYes:o.onYes,onNo:o.onNo});
 G.calmAsk={isOpen,close};
}
