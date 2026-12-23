/* A question before something big happens, in plain words, with buttons a finger can hit.

     ask({title, lines:[...], check:'...', yes:'...', no:'...', more:'...', onYes(checked), onNo(), onMore()})
     yes:'' leaves only the other button: something to read, nothing to choose
     waitFor(ready, then)      calls then() once ready() is true: no question over the loading screen or a talk

   Nothing happens until somebody chooses. Escape and the cross mean no. One question at a time; the next one waits.
   Everything is written as text, never as page. */
const CSS=`
#askFirst{position:fixed;inset:0;z-index:2147482000;display:flex;align-items:center;justify-content:center;padding:max(12px,env(safe-area-inset-top)) max(12px,env(safe-area-inset-right)) max(12px,env(safe-area-inset-bottom)) max(12px,env(safe-area-inset-left));background:rgba(20,32,26,.62);touch-action:manipulation}
#askFirst,#askFirst *{box-sizing:border-box}
#askFirst .ask-card{display:flex;flex-direction:column;width:min(480px,100%);max-height:100%;overflow:hidden;border:1px solid #dfc27f;border-radius:18px;background:#f5f0e4;color:#263d36;box-shadow:0 18px 50px rgba(10,20,14,.4);font:600 16px/1.45 Nunito,system-ui,sans-serif;text-align:left}
#askFirst h2{flex:none;margin:0;padding:15px 20px;background:#213f36;color:#fffaf0;font:400 22px/1.25 Georgia,'Times New Roman',serif;letter-spacing:0;text-shadow:none}
#askFirst .ask-body{flex:1 1 auto;min-height:0;overflow-y:auto;overscroll-behavior:contain;padding:14px 20px 4px}
#askFirst p{margin:0 0 10px;font-size:16px;line-height:1.45}
#askFirst p.big{font-weight:800}
#askFirst label{display:flex;align-items:center;gap:12px;min-height:52px;margin:2px 0 12px;padding:8px 14px;border:1px solid #d6ddcf;border-radius:13px;background:#fffaf0;font-size:15.5px;line-height:1.35;cursor:pointer}
#askFirst input{flex:none;width:24px;height:24px;margin:0;accent-color:#2f5a48}
#askFirst .ask-do{flex:none;display:flex;flex-wrap:wrap;gap:10px;padding:8px 20px 18px}
#askFirst button{flex:1 1 0;min-width:0;min-height:52px;margin:0;padding:8px 14px;border:1px solid #c9d3c0;border-radius:13px;background:#fffaf0;color:#263d36;box-shadow:none;font:800 16px/1.25 Nunito,system-ui,sans-serif;letter-spacing:0;text-transform:none;text-shadow:none;cursor:pointer;touch-action:manipulation}
#askFirst button.more{flex:1 0 100%}
#askFirst button.yes{background:#dfc27f;border-color:#dfc27f}
#askFirst :is(button,input,label):focus-visible,#askFirst label:has(input:focus-visible){outline:3px solid #2f7a5c;outline-offset:2px}
@media(max-height:430px){#askFirst .ask-card{width:min(620px,100%)}#askFirst h2{padding:9px 18px;font-size:19px}#askFirst .ask-body{padding:9px 18px 0}#askFirst p{margin-bottom:6px;font-size:15px;line-height:1.35}#askFirst label{min-height:46px;margin-bottom:6px;padding:5px 12px}#askFirst .ask-do{padding:6px 18px 10px}#askFirst button{min-height:46px}}
`;
export function installAskFirst({doc=document,lock=()=>{}}={}){
 const queue=[];let open=null;
 function next(){
  if(open||!queue.length)return;const q=queue.shift();
  if(!doc.getElementById('ask-first-css')){const s=doc.createElement('style');s.id='ask-first-css';s.textContent=CSS;doc.head.appendChild(s);}
  const el=(tag,cls,text)=>{const e=doc.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e;};
  const wrap=el('div');wrap.id='askFirst';wrap.setAttribute('role','dialog');wrap.setAttribute('aria-modal','true');wrap.setAttribute('aria-labelledby','askFirstTitle');
  const card=el('div','ask-card'),head=el('h2','',q.title),body=el('div','ask-body'),row=el('div','ask-do');head.id='askFirstTitle';
  for(const line of q.lines||[])if(line)body.append(Array.isArray(line)?el('p','big',line[0]):el('p','',line));
  let box=null;
  if(q.check){const l=el('label');box=el('input');box.type='checkbox';l.append(box,el('span','',q.check));body.append(l);}
  const no=el('button','no',q.no||'No'),yes=el('button','yes',q.yes||'Yes');no.type=yes.type='button';
  const more=q.more?el('button','more',q.more):null;if(more){more.type='button';more.onclick=()=>answer('more');row.append(more);}
  row.append(no);if(q.yes!=='')row.append(yes);card.append(head,body,row);wrap.append(card);
  const before=doc.activeElement;let done=false;
  function answer(said){
   if(done)return;done=true;const ticked=!!box?.checked;wrap.remove();open=null;lock(false);
   try{if(before?.isConnected&&before!==doc.body)before.focus({preventScroll:true});}catch(e){}
   try{if(said==='more')q.onMore?.();else if(said)q.onYes?.(ticked);else q.onNo?.();}finally{next();}
  }
  no.onclick=()=>answer(false);yes.onclick=()=>answer(true);
  /* The horse must not hear the keys, and a press beside the card is not an answer. */
  wrap.addEventListener('keydown',e=>{
   e.stopPropagation();
   if(e.key==='Escape'){e.preventDefault();answer(false);}
   else if(e.key==='Tab'){const list=[box,more,no,yes].filter(b=>b?.isConnected),i=list.indexOf(doc.activeElement);e.preventDefault();list[(i+(e.shiftKey?list.length-1:1)+(i<0&&e.shiftKey?1:0))%list.length].focus();}
  });
  for(const t of ['keyup','pointerdown','pointerup','click','wheel','touchstart','touchmove'])wrap.addEventListener(t,e=>e.stopPropagation(),{passive:true});
  wrap.addEventListener('mousedown',e=>{e.stopPropagation();if(!e.target.closest('button,label'))e.preventDefault();});
  open={answer};lock(true);doc.body.appendChild(wrap);no.focus({preventScroll:true});
 }
 return {ask(q){queue.push(q);next();},get open(){return !!open;},answer:said=>open?.answer(said)};
}
export function waitFor(ready,then,every=350){(function look(){let ok=false;try{ok=ready();}catch(e){}if(ok)then();else setTimeout(look,every);})();}
