/* The chat lines over the ranch. The newest line is the one to read, so it is always in sight. Only somebody who has
   rolled up to read an older line stays where she is, until she is back at the end.

     createChatFeed(feed,{most}) -> {add(node,fadeMs,faded), get reading}

   While the lines are hidden (photo mode, a menu) they have no size and cannot be moved, so the last place is
   taken up again as soon as they are shown. `long` on the element says that there is more than fits. */
const NEAR=28;                                                                  // less than one line from the end counts as the end
export function createChatFeed(feed,{most=()=>30,Resize=globalThis.ResizeObserver,later=setTimeout,frame=globalThis.requestAnimationFrame||(f=>f())}={}){
 let reading=false;
 const shown=()=>feed.clientHeight>0,left=()=>feed.scrollHeight-feed.scrollTop-feed.clientHeight;
 const follow=()=>{if(!reading&&shown())feed.scrollTop=feed.scrollHeight;feed.classList.toggle('long',shown()&&feed.scrollHeight>feed.clientHeight+2);};
 feed.addEventListener('scroll',()=>{if(shown())reading=left()>=NEAR;},{passive:true});
 feed.addEventListener('wheel',e=>{if(feed.classList.contains('long'))e.stopPropagation();},{passive:true});       // the wheel turns the lines, not the camera
 if(Resize)new Resize(follow).observe(feed);                                    // shown again, or the phone was turned
 function add(node,fadeMs=9000,faded='0.45'){
  const at=feed.scrollTop;let gone=0;
  feed.appendChild(node);
  while(feed.children.length>most()){const h=feed.scrollHeight;feed.removeChild(feed.firstChild);gone+=h-feed.scrollHeight;}
  if(reading)feed.scrollTop=Math.max(0,at-gone);
  follow();frame(follow);
  later(()=>{if(node.parentNode)node.style.opacity=faded;},fadeMs);
  return node;
 }
 return {add,get reading(){return reading;}};
}
