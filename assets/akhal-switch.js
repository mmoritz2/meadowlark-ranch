/** The try-out of a horse body that may be sold (assets/models/akhal/ATTRIBUTION.md). Off unless the address says ?body=akhal. */
export const AKHAL_BODY_ON=typeof location!=='undefined'&&/[?&]body=akhal\b/.test(location.search);
/** The breeds that wear it while it is tried out. */
export const AKHAL_BODY_KEYS=Object.freeze(['akhal']);
