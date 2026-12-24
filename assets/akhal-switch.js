/* Who wears the horse body that may be sold (assets/models/akhal/ATTRIBUTION.md): the Friesians and all winged horses,
 * see PROUD_KINDS in akhal-proud.js. The address can say otherwise, to compare: ?body=old leaves every horse as he was,
 * ?body=akhal gives the lean golden body to the Akhal-Teke as well. */
const asked=(/[?&]body=(\w+)/.exec(globalThis.location?.search||'')||[])[1];
export const AKHAL_BODY_ON=asked!=='old';
/** Breeds that wear the lean body. */
export const AKHAL_BODY_KEYS=Object.freeze(asked==='akhal'?['akhal']:[]);
