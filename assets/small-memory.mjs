// An iPhone, an iPad and most Android devices share one small memory between the page and the graphics card, and close whatever
// takes too much of it. There the ranch keeps big pictures at half their size (a small screen cannot show more) and lets the
// numbers of its shapes lie on the graphics card only (array-rest.mjs). `?small` tries it on a computer, `?small=0` holds it back.
export function smallMemory({agent=globalThis.navigator?.userAgent||'',touch=globalThis.navigator?.maxTouchPoints||0,search=globalThis.location?.search||'',screen=globalThis.screen}={}){
 const asked=/[?&]small(?:=(\w+))?(?:&|$)/.exec(search);if(asked&&/^(0|no|off)$/.test(asked[1]||''))return null;
 // An iPad calls itself a Macintosh; no Macintosh has a touch screen.
 if(!asked&&!/iPhone|iPad|iPod|Android/.test(agent)&&!(/Macintosh/.test(agent)&&touch>1))return null;
 const side=Math.min(screen?.width||0,screen?.height||0),phone=asked?asked[1]!=='tablet':/iPhone|iPod/.test(agent)||side>0&&side<=500;
 // Pictures with at least so many pixels lose their largest size.
 return {phone,halve:phone?1024*1024:2048*2048};
}
