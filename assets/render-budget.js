// Keep Retina/large windows from multiplying every shadow, cloud and AO pass.
// Scene detail remains controlled by the selected graphics tier.
export function renderPixelRatio(width,height,deviceRatio,tier='high') {
 const budget={high:{pixels:2600000,ratio:1.5,least:1.25},medium:{pixels:1500000,ratio:1.25},low:{pixels:850000,ratio:1}}[tier]||{pixels:2600000,ratio:1.5,least:1.25};
 // On an ordinary (not Retina) screen, High draws a little finer than the screen itself.
 return Math.min(Math.max(.1,deviceRatio||1,deviceRatio>=1?budget.least||0:0),budget.ratio,Math.sqrt(budget.pixels/(Math.max(1,width)*Math.max(1,height))));
}
