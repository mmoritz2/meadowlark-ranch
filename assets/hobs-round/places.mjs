/* Where Hob's round lies in the land. Found with the running game (level, dry, off the tracks, off the paths and off every building plot) and looked at one by one.
   things: [x,z] · houses and chests: [x,z,turn] · rests: [x,z, the way a sitting rider looks]. Trees step aside at ROUND_GLADES (make-room.mjs), so all of it is
   free on every visit although the woods are strewn afresh each time. */
const D=Object.freeze;
export const PLACES=D({things:D({
 ferry1:[9.7,119.6],ferry2:[37.3,95.4],ferry3:[22.5,111.5],ferry4:[44.3,125.1],ferry5:[32.1,124],ferry6:[42.1,104.3],
 mill1:[138.4,-30.6],mill2:[176.4,-15.5],mill3:[150.4,-17],mill4:[158.8,-21],mill5:[171.8,-29.4],mill6:[164.9,-11.6],
 school1:[-1.6,-35.9],school2:[-10,-46.4],school3:[17.1,-25.4],school4:[0.1,-46.6],school5:[17.2,-56.9],school6:[11.8,-63.1],
 smithy1:[85.4,-46.9],smithy2:[88.6,-20.6],smithy3:[71.6,-12.2],smithy4:[75.8,-20.2],smithy5:[90.9,-34.6],smithy6:[79.7,-32.4],
 doctor1:[-58.1,-68.7],doctor2:[-79,-56.8],doctor3:[-78.6,-89.7],doctor4:[-79.4,-80.9],doctor5:[-52.7,-91.9],doctor6:[-64.5,-57.3],
 shepherd1:[59.2,248],shepherd2:[71.7,248.2],shepherd3:[40.3,238.2],shepherd4:[44.5,217.9],shepherd5:[59.8,221.8],shepherd6:[47.5,225.8],
 baker1:[-12.3,-75.7],baker2:[-21,-81.7],baker3:[-28.4,-76.5],baker4:[-21.6,-95],baker5:[-33.8,-95.5],baker6:[-2.6,-81.4],
 station1:[-330.7,-293],station2:[-303.6,-308.4],station3:[-296.2,-301.8],station4:[-318.6,-298.5],station5:[-310.5,-312],station6:[-289,-294.8],
 painter1:[-312.8,268.1],painter2:[-307.7,280.2],painter3:[-292.8,286.5],painter4:[-299.3,262.9],painter5:[-289,269.8],painter6:[-282.3,285.2],
 post1:[-3.8,83.3],post2:[6.9,81.9],post3:[-7.4,92.9],post4:[-12.6,81.3],post5:[-17,72.3],post6:[-15.6,91.9]}),
 houses:D({ferry:[28.6,111.9,0.4],mill:[160.7,-30.4,0.4],school:[10.2,-43.5,0.4],smithy:[81.8,-26.1,0.4],doctor:[-69.4,-77.1,0.4],shepherd:[57.8,233.2,0.4],baker:[-13.1,-87.6,0.4],station:[-311.5,-299,0.4],painter:[-297.7,271.8,0.4],post:[-3.1,76.7,0.4]}),
 rests:D({ferry:[32.6,117,-0.17],mill:[155.1,-25.8,2.39],school:[14.3,-38.4,1.91],smithy:[76.3,-24.2,-2.29],doctor:[-74.4,-80.7,-2.64],shepherd:[63.6,233.2,-1.98],baker:[-18.8,-86.4,0.21],station:[-313.3,-290.8,1.65],painter:[-302.6,267.6,-1.56],post:[-8.1,73.5,3.03]}),
 chests:D({falls:[345.2,74.1,-0.2],arch:[-336.4,263.7,2.22],sisters:[-54.4,336.3,-0.78],chalk:[-87.2,202,-0.54],oak:[6.5,-192.3,2.16],mill:[84.9,-35.2,-0.09],tower:[308.2,-13.1,-0.17],ruin:[-284.1,-98.8,0.44],ford:[98.9,-78.4,1.06],station:[-289.3,-315.4,-1.81],spurs:[-167.1,-6.2,0.85],minehead:[-93.4,-348.2,1.21],edge:[-110.2,370.6,2.82],mesa:[-236,133.8,1.06],amber:[311.8,-277.4,-2.14],reeds:[301.5,327.5,2.54],pinetop:[-125.6,-183.1,0.6],harrier:[164.2,360.9,-0.36],lake:[48.1,12.8,-1.46],hedge:[28.1,-22.9,2.3],barley:[219.4,-89.3,-2.75],bank:[-29.3,115.6,-0.07],white:[-250,-350,-0.6],dry:[-323.6,255.8,2.62]})});
const round=(o,r)=>Object.values(o).map(([x,z])=>D({x,z,r,trees:true}));
export const ROUND_GLADES=D([...round(PLACES.houses,5.4),...round(PLACES.rests,2.6),...round(PLACES.chests,1.5),...round(PLACES.things,1)]);
