/* Safari's own Math.hypot takes 16 billionths of a second where a square root takes 2, and building the ranch asks for some
   seventy million distances. Same answers to the last digit but one; sizes a square cannot hold still go the long way. */
(()=>{
 if(typeof navigator==='undefined'||!/apple/i.test(navigator.vendor||''))return;
 const whole=Math.hypot,root=Math.sqrt;
 Math.hypot=function hypot(a,b,c){
  const n=arguments.length,r=n===2?root(a*a+b*b):n===3?root(a*a+b*b+c*c):NaN;
  return r>1e-140&&r<1e150?r:whole.apply(Math,arguments);
 };
})();
/* Slow connections are still loading; only an actual failure displays an error. */
(()=>{
 performance.setResourceTimingBufferSize?.(5000); // the browser remembers 250 files by itself; assets/kept-files.js needs all their names
 const get=id=>document.getElementById(id);
 let failed=false,finished=false,broken=false,seen=0,still=0,late=0,sign='',last=performance.now();
 const retry=get('loadRetry'),help=get('loadHelp');
 // How long the last start took here: the bar takes the same time (ranch-intro.css). Only a start that was watched counts.
 const began=performance.now();let watched=document.visibilityState==='visible';
 document.addEventListener('visibilitychange',()=>{if(document.visibilityState!=='visible')watched=false;});
 try{const ms=+localStorage.getItem('meadowlarkStartTook');if(ms>=6000&&ms<=120000)get('load').style.setProperty('--start-takes',ms/1000+'s');}catch{}
 /* Somebody who comes back is met by her own horse: the picture the stall menu has laid by (assets/welcome-picture.mjs). The name must
    still stand in her ranch, so that a new ranch, or one brought from elsewhere, does not begin with a horse that is not there. */
 try{
  const own=JSON.parse(localStorage.getItem('mlrWelcome')||'null'),h=own?.now,shape=(w,h)=>h<=500&&w>h?'phone':w>=h?'wide':'tall',key=h&&h.id+'|'+shape(innerWidth,innerHeight);
  if(h&&own.have?.[key]&&(localStorage.getItem('starRanchFable_v1')||'').includes('"name":'+JSON.stringify(h.name))){
   const load=get('load'),back=()=>load.classList.remove('own'),late=setTimeout(back,2500),door=indexedDB.open('meadowlark-welcome',1);load.classList.add('own');
   door.onupgradeneeded=()=>door.transaction.abort();door.onerror=()=>{clearTimeout(late);back();};
   door.onsuccess=()=>{const ask=door.result.transaction('pictures').objectStore('pictures').get(key);ask.onerror=door.onerror;
    ask.onsuccess=()=>{if(!ask.result)return door.onerror();const i=new Image(),at=URL.createObjectURL(ask.result);i.className='intro-own';i.alt='';i.onerror=door.onerror;
     i.onload=()=>{clearTimeout(late);URL.revokeObjectURL(at);door.result.close();if(!load.classList.contains('own'))return;load.querySelector('.intro-landscape').append(i);const line=document.createElement('b');line.textContent=h.name+' is waiting for you';load.querySelector('.intro-location span').append(line);get('loadTitle').textContent='Saddling up '+h.name;requestAnimationFrame(()=>requestAnimationFrame(()=>load.classList.add('met')));};
     i.src=at;};};
  }
 }catch{}
 if(retry)retry.onclick=()=>location.reload();
 /* Left before the end, by "Retry loading" or by closing the page. Only a real error counts against a ranch that was just
    loaded (assets/ranch-keeper.mjs): a slow connection does not. */
 for(const kind of ['error','unhandledrejection'])window.addEventListener?.(kind,()=>{broken=true;});
 window.addEventListener?.('pagehide',()=>{if(!failed&&!broken)window.GameLoading.slow?.();});
 document.addEventListener('keydown',e=>{
  if(e.key!=='Tab'||!get('load')||get('load').classList.contains('behind'))return;
  const take=get('loadTake');e.preventDefault();if(take&&!take.hidden&&document.activeElement===retry)take.focus();else if(retry&&!retry.hidden)retry.focus();
 });
 const BUSY='Still loading. This device is very busy, so it can take a few minutes. Closing other games and tabs helps.';
 function offerRetry(message){if(help){help.textContent=message;help.hidden=false;}if(retry)retry.hidden=false;}
 /* The ranch lies in this browser, and this browser cannot open it: the button gives it along to another one, as a link that
    features/account-economy.js understands. What stands behind the # stays on the device and is never sent to the server. */
 function offerRanch(){
  const take=get('loadTake');let link='';
  try{const ranch=JSON.parse(localStorage.getItem('starRanchFable_v1'));if(!take||!ranch?.horses?.length)return;delete ranch.ww;link=location.origin+location.pathname+'#import='+encodeURIComponent(btoa(unescape(encodeURIComponent(JSON.stringify(ranch)))));}catch{return;}
  take.hidden=false;if(help)help.textContent='Your saved ranch is safe in this browser. Restarting the device usually helps. Or play in another browser, for example Chrome, and take your ranch along with the button.';
  const told=()=>{if(help)help.textContent='Your ranch is copied! Now open another browser, for example Chrome. Paste it at the top, where the web address goes, and press Enter.';take.textContent='Copy it once more';};
  take.onclick=()=>{const byHand=()=>{try{prompt('Copy all of this:',link);}catch{}};try{navigator.clipboard.writeText(link).then(told,byHand);}catch{byHand();}};
 }
 window.GameLoading={
  /** the browser gives no 3D pictures, to this page or to any other: waiting does not help, another browser or a fresh start of the device does */
  noPictures(){this.fail('This browser cannot show 3D pictures right now.');if(!failed)return;if(help)help.textContent='Your saved ranch is safe in this browser. Close the browser completely and open it again. If that does not help, restart the device. Another browser may work too, but it starts with a new ranch.';offerRanch();},
  /** one quiet line under the bar */
  note(text){if(finished||failed||!help)return;help.textContent=text;help.hidden=false;},
  stage(label){if(failed||finished)return;const text=get('loadpct');if(text)text.textContent=label;},
  fail(message){if(finished)return;failed=true;get('load')?.classList.add('load-failed');get('load')?.classList.remove('behind');const title=get('loadTitle');if(title)title.textContent='Let’s try that again';const text=get('loadpct');if(text)text.textContent=message;offerRetry('Your saved ranch is safe. Check your connection, then retry.');},
  ready(){if(failed)return;finished=true;if(watched)try{localStorage.setItem('meadowlarkStartTook',Math.round(performance.now()-began));}catch{}if(retry)retry.hidden=true;if(help){help.hidden=true;help.textContent='';}get('load')?.classList.add('load-ready');const text=get('loadpct');if(text)text.textContent='Your horse is ready';},
 };
 function tick(){
  if(finished||failed||window.__gameModuleBlocked||!get('load'))return;
  const now=performance.now();if(document.visibilityState==='visible'){const step=Math.min(1000,now-last);seen+=step;still+=step;late+=Math.max(0,now-last-900);}last=now;
  // Starting again throws away everything that is already here, so it is offered only when nothing has moved for a while.
  const moved=(performance.getEntriesByType?.('resource').length||0)+'|'+(get('loadpct')?.textContent||'');if(moved!==sign){sign=moved;if(seen>500)still=0;}
  /* This clock is called twice a second. Where it is called many seconds late, again and again, the computer has too much to do beside
     the game: then the start is only slow, and starting again would make it slower still. */
  if(late>=12000&&still<60000){if(help){help.textContent=BUSY;help.hidden=false;}if(retry)retry.hidden=true;}
  // The page script ended half way: waiting does not help any more, fetching once more does.
  else if(broken&&still>=5000&&window.__gameModuleRan&&!window.__gameModuleDone)offerRetry('A part of the ranch did not arrive. Press the button to fetch it again. Your saved ranch is safe.');
  else if(still>=15000||seen>=90000)offerRetry('The first visit can take a little longer while your horse and world load. You can wait here or retry.');
  setTimeout(tick,500);
 }
 setTimeout(tick,500);
})();
