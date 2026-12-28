/* Races that always start. Somebody lines up and calls; whoever wants to ride along has a few seconds to come; the places that
   are still free then belong to the riders of the valley's other ranches, whom the computer rides. Nobody waits longer than
   they like, and nobody races an empty track. These are the rules alone: no page, no network, runs in node.
   One rider calls and keeps the list; the others follow the caller's last word. If that word does not come, everybody goes
   by the clock they have. Times travel as "so many milliseconds from now", because two computers seldom agree what time it is. */
export const PLACES=5,MOST=8,CLOSE=3300,CALL=CLOSE+8000,ALONE=5200,LONGER=8000,LONGEST=19000;   // eight seconds to come, then the places are given away and it counts down
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
/* A number between 0 and 1 that is the same on every computer for the same words. */
export function luck(words){let h=2166136261;for(const c of String(words))h=Math.imul(h^c.charCodeAt(0),16777619);h^=h>>>15;h=Math.imul(h,2246822519);h^=h>>>13;return (h>>>0)/4294967296;}
/* How many places the computer fills: five horses are a race, and with more friends than that nobody else comes. */
export const filled=people=>clamp(PLACES-Math.max(1,people|0),0,PLACES-1);
/* Which of the ranches send somebody: the same ones, in the same order, for everybody in this race. */
export function field(seed,pool,n){const left=[...pool],out=[];while(out.length<n&&left.length)out.push(left.splice(Math.floor(luck('who'+seed+'/'+out.length)*left.length),1)[0]);return out;}

/* The wait on the start line. `me` is my id, `caller` the id of whoever called. */
export function waiting({seed,me,caller=me,at,ids,open=true}){
 const list=[...new Set([caller,...(ids||[]),me])].slice(0,MOST);
 return {seed,me,caller,at,ids:list,open,gone:new Set()};
}
export const left=(w,now)=>w.at-now;
export const closes=(w,now)=>w.open&&left(w,now)<=CLOSE;
export const mine=w=>w.me===w.caller;
/* Somebody wants to ride along: only the caller decides, and only while there is time to take a place. */
export function comes(w,id,now){if(!mine(w)||!w.open||left(w,now)<=CLOSE-600||w.ids.includes(id)||w.ids.length>=MOST)return false;w.ids.push(id);w.gone.delete(id);return true;}
/* Somebody does not want to any more. Before the start their place is free again; afterwards the race goes on without them. */
export function goes(w,id){if(!w.ids.includes(id)||id===w.me)return false;if(w.open)w.ids=w.ids.filter(x=>x!==id);w.gone.add(id);return true;}
export function longer(w,now){if(!mine(w)||!w.open)return false;w.at=Math.min(now+LONGEST,w.at+LONGER);return true;}
export function atOnce(w,now){if(!mine(w)||!w.open||left(w,now)<=CLOSE+200)return false;w.at=now+CLOSE+100;return true;}
/* The caller's word about the list and the time. Their list counts even without me in it: I ride along all the same. */
export function hear(w,from,{w:wait,ids},now){
 if(from!==w.caller||mine(w))return false;
 if(typeof wait==='number')w.at=now+clamp(wait,0,LONGEST);
 if(Array.isArray(ids)&&ids.length)w.ids=[...new Set([w.caller,...ids,w.me])].slice(0,MOST+1);
 return true;
}
/* Everybody has a place on the line: the caller in the middle, the next ones right and left of them in turn. */
export const seat=(w,id=w.me)=>Math.max(0,w.ids.indexOf(id));
/* The lanes the computer's riders must leave alone, not counting mine: startLanes() already goes round the spot I stand on. */
export const taken=w=>Math.max(0,w.ids.length-1-(seat(w)>0?1:0));

/* Who is where. Rows are {name, arc (metres ridden), t (their time when they are through), gone}; the times decide among those
   who are home, the metres among those who still ride, and whoever left is last. */
export function standing(rows){
 const rank=r=>r.gone?2:r.t!=null?0:1;
 return [...rows].sort((a,b)=>rank(a)-rank(b)||(rank(a)===0?a.t-b.t:(b.arc||0)-(a.arc||0)));
}
/* When somebody who still rides will be home, as well as one can tell from here. */
export function comingHome(arc,fin,run,t,pace=7.4){const done=clamp((arc+run)/Math.max(1,fin+run),0,1);if(done>.12&&t>2)return t/done;return t+Math.max(0,fin-arc)/pace;}

/* How they ride up to the line behind you: a trot, a walk, and a halt in their own place. `to` is how many metres are left. */
export const rideUp=(to,time)=>to<=.02?0:clamp(Math.max(to*1.25,to/Math.max(.35,time-.35)),.7,4.6);

/* What a friendly race may be like. Unknown words become the plain race. */
export const LAPS=[1,2];
export function wishes(o={}){return {laps:o.laps===2?2:1,logs:o.logs!==false&&o.logs!==0,gifts:o.gifts!==false&&o.gifts!==0,who:['club','friends','me'].includes(o.who)?o.who:'club'};}

/* A second round goes from the last gate back to the first. No event rode there before, so these few metres are mown and kept
   free of trees like the tracks themselves (W.riddenTracks). Ends of RACE_ROUTES rr, r1, pp, bd, wt and ll: the test compares. */
export const BACK_TRACKS=Object.freeze([[[54,74],[0,66]],[[-5,40],[0,66]],[[-40,2],[-60,16]],[[-226,190],[-196,200]],[[-100,-112],[-80,-62]],[[-22,46],[-10,31]]]);
