/* THE ONE SWITCH for the horse-shaped dragons.
 * true  = the dragons named here have the body and stance of a proud horse under scales, plates, horns, crest and wings
 *         of their own (assets/dragon-horse.js).
 * false = they wear the creators' lizard bodies again, with their old menu pictures. The other ten dragons always do.
 * Names, prices, colours and saves are the same either way.
 * To look at the old bodies without editing: open the game with ?olddragon=1. */
export const HORSE_SHAPED_DRAGONS=true;
export const DRAGON_HORSE_KEYS=Object.freeze(['emberdrake','verdant','frostdrake','coaldrake','thunderdrake','reefdrake','honeydrake','peonydrake','moondrake']);
export const HORSE_SHAPED_DRAGONS_ON=HORSE_SHAPED_DRAGONS&&!/[?&]olddragon=1\b/.test(globalThis.location?.search||'');
