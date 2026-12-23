/* One lost request must not leave the world without its animals or the horses without their looks:
 * ask again, up to four times, with a short and growing wait. A plain "not there" (404) is an answer. */
export async function patientFetch(url,options,{fetcher=(...a)=>fetch(...a),tries=4,wait=n=>new Promise(r=>setTimeout(r,350*n))}={}){
 for(let attempt=1;;attempt++){
  try{const r=await fetcher(url,options);if(r.ok||r.status<500||attempt>=tries)return r;}
  catch(error){if(attempt>=tries)throw error;}
  await wait(attempt);
 }
}
