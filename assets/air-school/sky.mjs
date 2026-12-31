/* The six flights above the clouds, for the flying school: when they are open, how one gets to the start, and the cloud horses. */
import {SKY_COURSES,skyCourseOf,skyFlightOf} from './sky-courses.mjs?v=1';
export function createSkySchool(G,{herd}){
 const S=()=>G.skyIsles;
 return{COURSES:SKY_COURSES,courseOf:skyCourseOf,flightOf:skyFlightOf,
  /** '' or one short reason: the way up has to be found first */
  why(){const s=S();return !s?.visit?'This place opens later.':!s.kept().up?'First let a warm wind carry you up.':s.busy?'You are on your way already.':'';},
  /** puts horse and rider at the start; when they are still in the valley, up through the clouds first */
  async bring(plan){const s=S(),at=s.K.OFFSET;return !!await s.visit({x:plan.start.x-at[0],z:plan.start.z-at[2],heading:plan.start.heading});},
  late(on){S()?.late?.(on);},
  /** seven white horses with wings; the two nearest wear the coat of the high clouds */
  herd:plan=>herd(plan,['cirrus'])};
}
