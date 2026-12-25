/* Who wears the horse body that may be sold (assets/models/akhal/ATTRIBUTION.md): every horse, each breed in its own shape and coat.
 * Left out until they have one of their own: foals, the horse-shaped dragons and the black dragon.
 * Tests that plug the old body in (tools/old-horse.mjs) can say otherwise: ?body=old leaves every horse as he was, ?body=proud
 * changes only the Friesians and the winged horses. */
import {OLD_HORSE} from './old-horse-kit.mjs?v=1';
const asked=OLD_HORSE.profiles?(/[?&]body=(\w+)/.exec(globalThis.location?.search||'')||[])[1]:undefined;
export const AKHAL_BODY_ON=asked!=='old';
/** All natural breeds and the magic horses built on them (akhal-breeds.js). */
export const AKHAL_BREEDS_ON=AKHAL_BODY_ON&&asked!=='proud';
