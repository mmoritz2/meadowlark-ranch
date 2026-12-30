/* Where Hob's round lies in the land. Found with the running game (level, dry, off the tracks, off the paths and off every building plot) and looked at one by one.
   things: [x,z] · houses and chests: [x,z,turn] · rests: [x,z, the way a sitting rider looks, -1 = the cloth goes to the other side]. Trees step aside at ROUND_GLADES (make-room.mjs), so all of it is
   free on every visit although the woods are strewn afresh each time. */
const D=Object.freeze;
export const PLACES=D({things:D({
 ferry1:[9.7,119.6],ferry2:[37.3,95.4],ferry3:[22.5,111.5],ferry4:[44.3,125.1],ferry5:[32.1,124],ferry6:[42.1,104.3],
 mill1:[138.4,-30.6],mill2:[176.4,-15.5],mill3:[150.4,-17],mill4:[158.8,-21],mill5:[171.8,-29.4],mill6:[164.9,-11.6],
 school1:[-1.6,-35.9],school2:[-10,-46.4],school3:[17.1,-25.4],school4:[0.1,-46.6],school5:[17.2,-56.9],school6:[11.8,-63.1],
 smithy1:[85.4,-46.9],smithy2:[88.6,-20.6],smithy3:[71.6,-12.2],smithy4:[75.8,-20.2],smithy5:[90.9,-34.6],smithy6:[79.7,-32.4],
 doctor1:[-54.1,-120.4],doctor2:[-66.7,-100.8],doctor3:[-61.7,-113.4],doctor4:[-39.9,-99.8],doctor5:[-61.3,-128.8],doctor6:[-37.4,-116.4],
 shepherd1:[59.2,248],shepherd2:[71.7,248.2],shepherd3:[40.3,238.2],shepherd4:[44.5,217.9],shepherd5:[59.8,221.8],shepherd6:[47.5,225.8],
 baker1:[-41.2,-114.4],baker2:[-42.6,-90.8],baker3:[-22.1,-94],baker4:[-33.4,-93.1],baker5:[-49.6,-104],baker6:[-58.3,-106],
 station1:[-330.7,-293],station2:[-303.6,-308.4],station3:[-296.2,-301.8],station4:[-318.6,-298.5],station5:[-310.5,-312],station6:[-289,-294.8],
 painter1:[-283.8,233],painter2:[-257,240.3],painter3:[-264.5,231.7],painter4:[-261,257.1],painter5:[-288.4,245.4],painter6:[-248.4,246.8],
 post1:[-3.8,83.3],post2:[6.9,81.9],post3:[-7.4,92.9],post4:[-12.6,81.3],post5:[-17,72.3],post6:[-15.6,91.9]}),
 houses:D({ferry:[28.6,111.9,0.4],mill:[160.7,-30.4,0.4],school:[10.2,-43.5,0.4],smithy:[81.8,-26.1,0.4],doctor:[-55.6,-113,0.4],shepherd:[57.8,233.2,0.4],baker:[-36,-105.8,0.4],station:[-311.5,-299,0.4],painter:[-268.2,248.3,0.4],post:[-3.1,76.7,0.4]}),
 rests:D({ferry:[32.6,117,-0.17],mill:[155.1,-25.8,2.39],school:[14.3,-38.4,1.91],smithy:[76.3,-24.2,-2.29],doctor:[-51.6,-107.9,-2.31],shepherd:[63.6,233.2,-1.98],baker:[-36.9,-97.5,0.36],station:[-313.3,-290.8,1.65],painter:[-266.5,240.7,-1.19,-1],post:[-8.1,73.5,3.03]}),
 chests:D({falls:[341.2,60.6,-2.82],arch:[-336.4,263.7,2.22],sisters:[-54.4,336.3,-0.78],chalk:[-87.2,202,-0.54],oak:[6.5,-192.3,2.16],mill:[84.9,-35.2,-0.09],tower:[308.2,-13.1,-0.17],ruin:[-284.1,-98.8,0.44],ford:[98.9,-78.4,1.06],station:[-289.3,-315.4,-1.81],spurs:[-167.1,-6.2,0.85],minehead:[-93.4,-348.2,1.21],edge:[-110.2,370.6,2.82],mesa:[-236,133.8,1.06],amber:[311.8,-277.4,-2.14],reeds:[301.5,327.5,2.54],pinetop:[-125.6,-183.1,0.6],harrier:[164.2,360.9,-0.36],lake:[50.4,12.4,-1.46],hedge:[28.1,-22.9,2.3],barley:[219.4,-89.3,-2.75],bank:[-29.3,115.6,-0.07],white:[-274,-354,0.9],dry:[-309.2,266.4,1]})});
const round=(o,r)=>Object.values(o).map(([x,z])=>D({x,z,r,trees:true}));
export const ROUND_GLADES=D([...round(PLACES.houses,5.4),...round(PLACES.rests,2.6),...round(PLACES.chests,1.5),...round(PLACES.things,1)]);
