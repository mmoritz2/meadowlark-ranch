// Keep Retina/large windows from multiplying every shadow, cloud and AO pass.
// Scene detail remains controlled by the selected graphics tier.
export function renderPixelRatio(width,height,deviceRatio,tier='high') {
 const budget={high:{pixels:1650000,ratio:1.5},medium:{pixels:1100000,ratio:1.25},low:{pixels:850000,ratio:1}}[tier]||{pixels:1650000,ratio:1.5};
 // A phone has a small, very dense screen. The caps above are for computers and left it drawing a
 // third of its own budget, so it looked blurred. The pixel budgets themselves are the same for all.
 const phone=Math.min(width,height)<=500&&deviceRatio>=2.5;
 if(phone)budget.ratio={high:2,medium:1.75,low:1.5}[tier]||2;
 return Math.min(Math.max(.1,deviceRatio||1),budget.ratio,Math.sqrt(budget.pixels/(Math.max(1,width)*Math.max(1,height))));
}
