// Keep Retina/large windows from multiplying every shadow, cloud and AO pass.
// Scene detail remains controlled by the selected graphics tier.
export function renderPixelRatio(width,height,deviceRatio,tier='high',most=0) {
 const budget={high:{pixels:2600000,ratio:1.5,least:1.25},medium:{pixels:1500000,ratio:1.25},low:{pixels:850000,ratio:1}}[tier]||{pixels:2600000,ratio:1.5,least:1.25};
 // A phone has a small, very dense screen. The caps above are for computers and left it drawing a
 // third of its own budget, so it looked blurred. The pixel budgets themselves are the same for all.
 const phone=Math.min(width,height)<=500&&deviceRatio>=2.5;
 if(phone)budget.ratio={high:2,medium:1.75,low:1.5}[tier]||2;
 if(most>0)budget.ratio=Math.min(budget.ratio,most); // a phone with little memory (small-memory.mjs)
 // On an ordinary (not Retina) screen, High draws a little finer than the screen itself.
 return Math.min(Math.max(.1,deviceRatio||1,deviceRatio>=1?budget.least||0:0),budget.ratio,Math.sqrt(budget.pixels/(Math.max(1,width)*Math.max(1,height))));
}
