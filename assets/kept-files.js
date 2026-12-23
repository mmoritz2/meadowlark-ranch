/* The page's half of sw.js. After the ride has begun it names the files it has used, a few at a time, so that the
   next visit finds them on this computer; and it starts once more if the server got a new build while this one was
   still loading, because one page must never be built from two builds. */
(()=>{
 const sw=navigator.serviceWorker;
 if(!sw||location.protocol!=='https:'&&!/[?&]keep\b/.test(location.search))return; // helpers on localhost always get the files from the folder
 const loading=()=>!!document.getElementById('load'),wait=ms=>new Promise(ok=>setTimeout(ok,ms));
 const state=window.KeptFiles={kept:0,had:0,other:0,rounds:0,done:false,unknown:false};
 sw.addEventListener('message',e=>{
  const m=e.data||{};
  if(m.type==='another-build'){
   state.other++;
   // Only behind the loading picture, and only once: a ride is never interrupted.
   let before=0;try{before=+sessionStorage.getItem('mlrNewBuild')||0;}catch{}
   if(!loading()||Date.now()-before<120000)return;
   try{sessionStorage.setItem('mlrNewBuild',String(Date.now()));}catch{return;}
   location.reload();
  }
 });
 sw.startMessages?.();
 let number=0;
 function tell(message){return new Promise(ok=>{
  const id=++number,to=sw.controller,done=m=>{sw.removeEventListener('message',hear);clearTimeout(end);ok(m);},hear=e=>{if(e.data?.type==='kept'&&e.data.id===id)done(e.data);},end=setTimeout(()=>done(null),60000);
  if(!to){ok(null);return;}
  sw.addEventListener('message',hear);to.postMessage({type:'keep',id,...message});
 });}
 async function keep(){
  const told=new Set();
  for(let quiet=0;quiet<3;){
   const urls=[...new Set(performance.getEntriesByType('resource').map(r=>r.name.split('#')[0]))].filter(u=>u.startsWith(location.origin)&&!u.includes('/api/')&&!told.has(u));
   for(let i=0;i<urls.length;i+=12){
    while(document.hidden)await wait(2000);
    const some=urls.slice(i,i+12),answer=await tell({urls:some});state.rounds++;
    if(!answer||answer.unknown||answer.error){state.unknown=true;return;} // the page and the list do not belong together: nothing is kept, the network decides
    for(const u of some)told.add(u);state.kept+=answer.kept;state.had+=answer.had;state.other+=answer.other;
    await wait(answer.kept?250:20); // one small piece at a time beside the ride
   }
   if(urls.length)quiet=0;else quiet++;
   if(quiet===1)await tell({urls:[],done:true});
   state.done=quiet>0;await wait(20000);
  }
 }
 async function start(){
  // On a first visit the worker comes after the start: until then the files take the straight way, which is quicker.
  while(loading())await wait(1000);
  try{await sw.register('sw.js');await sw.ready;}catch{return;}
  await wait(15000);
  if(!sw.controller)await wait(5000);
  await keep();
 }
 if(document.readyState==='complete')start();else addEventListener('load',start);
})();
