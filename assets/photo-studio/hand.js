/* A picture leaves the game: a phone opens its own sheet (photos, messages, printer), a computer puts it into the downloads. */
export const fileName=(t=Date.now())=>{const d=new Date(t),p=n=>String(n).padStart(2,'0');return 'meadowlark-ranch-'+d.getFullYear()+'-'+p(d.getMonth()+1)+'-'+p(d.getDate())+'-'+p(d.getHours())+p(d.getMinutes())+p(d.getSeconds())+'.jpg';};
export const asFile=(blob,t)=>new File([blob],fileName(t),{type:'image/jpeg'});
export const canShare=f=>{try{return document.body.classList.contains('touch')&&!!navigator.canShare?.({files:[f]});}catch(e){return false;}};
/** 'shared', 'saved' or 'no' (somebody closed the sheet) */
export async function handOver(f){
 if(canShare(f)){try{await navigator.share({files:[f]});return 'shared';}catch(e){if(e?.name==='AbortError')return 'no';}}
 const u=URL.createObjectURL(f),a=document.createElement('a');a.href=u;a.download=f.name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),6e4);return 'saved';
}
