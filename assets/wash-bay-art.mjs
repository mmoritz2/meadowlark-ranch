/* The wash bay: a floor of rubber mats with a drain, open at both ends so that a horse can walk straight
   through, and a wall of boards on one side with a tap, a coiled hose, a shelf and a bucket. Built from the same
   joinery and materials as the other pieces (ranch-builder-art.js). x: the open side, z: the way he walks. */
export function buildWashBay(b,K){
 const {T,mats:M}=K,PI=Math.PI,mix=(key,color,rough,metal=0)=>{const k='wash '+key;return made.get(k)||(made.set(k,K.material(k,color,rough,metal)),made.get(k));};
 const mat=mix('rubber mat','#2b2f30',.86),hose=mix('garden hose','#2f5a4c',.52),soapA=mix('soap green','#6f9c84',.34),soapB=mix('soap rose','#c98f93',.34),sponge=mix('sponge','#d9b45c',.97),bristle=mix('bristle','#c7b48c',.95);
 // the floor
 b.box(2.86,.07,3.1,M.mortar,.02,.012,0,null,.02);
 for(const x of[-.69,.71])for(const z of[-.80,.80]){b.box(1.36,.016,1.36,mat,x,.053,z,null,.006);for(let i=0;i<9;i++)b.box(1.26,.006,.035,mat,x,.063,z-.56+i*.14,null,.002);}
 b.box(2.76,.012,.13,M.iron,.01,.050,0,null,.003);for(let i=0;i<30;i++)b.box(.052,.010,.115,M.steel,-1.32+i*.092,.0565,0,null,.002);
 // the wall of boards
 for(const z of[-1.42,0,1.42]){b.box(.12,2.36,.12,M.oak,-1.40,1.16,z);b.box(.16,.05,.16,M.iron,-1.40,.07,z,null,.004);}
 for(let i=0;i<11;i++)b.box(.032,.158,2.80,M.aged,-1.335,.22+i*.168,0,[0,0,(i%3-1)*.006]);
 b.box(.17,.055,3.02,M.oak,-1.38,2.05,0);
 // a little roof over the shelf
 for(const z of[-1.42,0,1.42])b.beam([-1.46,2.36,z],[-.80,2.16,z],.06,.075,M.oak);
 for(let i=0;i<5;i++)b.box(.165,.026,3.16,M.aged,-1.50+i*.155,2.415-i*.047,0,[0,0,-.295]);
 // the tap
 const tap=.62;b.tube([[-1.30,.06,tap],[-1.30,.6,tap],[-1.30,1.06,tap]],.017,M.brass);b.tube([[-1.30,1.04,tap],[-1.24,1.09,tap],[-1.17,1.07,tap],[-1.155,1.0,tap]],.019,M.brass);b.sphere(.030,.030,.030,M.brass,-1.27,1.085,tap);
 b.cylinder(.008,.008,.07,M.brass,-1.262,1.135,tap,null,8);b.torus(.036,.008,M.brass,-1.262,1.17,tap,[PI/2,0,0]);for(const y of[.35,.85])b.box(.05,.03,.07,M.iron,-1.31,y,tap,null,.004);
 // the hose on its hook
 const hz=.12,hy=1.12;b.tube([[-1.32,hy+.20,hz],[-1.24,hy+.20,hz],[-1.21,hy+.25,hz]],.013,M.iron);for(let i=0;i<5;i++)b.torus(.215-.008*(i%2),.0135,hose,-1.302+i*.024,hy+(i%2)*.006,hz,[0,PI/2,0]);
 b.tube([[-1.155,.98,tap],[-1.15,.80,tap-.02],[-1.17,.78,.40],[-1.21,.88,.20],[-1.22,.92,.10]],.0135,hose);
 b.tube([[-1.21,hy-.2,hz],[-1.18,.70,hz-.12],[-1.19,.60,hz-.17],[-1.21,.72,hz-.2]],.0135,hose);b.cylinder(.013,.02,.09,M.brass,-1.212,.765,hz-.205,[.2,0,0],12);
 // the shelf
 b.box(.24,.032,1.02,M.oak,-1.20,1.27,-.80);for(const z of[-1.2,-.4]){b.beam([-1.31,1.02,z],[-1.12,1.25,z],.035,.035,M.oak);}
 const bottle=(z,h,r,m)=>{b.cylinder(r,r,h,m,-1.20,1.287+h/2,z,null,18);b.cylinder(r*.42,r,h*.16,m,-1.20,1.287+h*1.08,z,null,18);b.cylinder(r*.40,r*.40,h*.13,M.cloth,-1.20,1.287+h*1.2,z,null,14);b.cylinder(r*1.012,r*1.012,h*.42,M.cloth,-1.20,1.287+h*.48,z,null,18);};
 bottle(-1.18,.20,.042,soapA);bottle(-1.05,.165,.046,soapB);bottle(-.92,.235,.038,M.yellow);
 b.box(.115,.062,.165,sponge,-1.19,1.32,-.70,[0,.25,0],.02);b.box(.075,.032,.18,M.oak,-1.20,1.332,-.46,[0,-.3,0],.012);b.box(.066,.028,.165,bristle,-1.20,1.302,-.46,[0,-.3,0],.004);
 // the bucket, half full
 b.lathe([[0,0],[.125,0],[.13,.01],[.165,.27],[.172,.275],[.165,.282],[.156,.27],[.121,.018],[0,.018]],M.steel,-1.08,.06,-.95);b.cylinder(.148,.14,.006,M.water,-1.08,.26,-.95,null,24);b.torus(.165,.006,M.iron,-1.08,.335,-.95,[-.5,0,0],PI);
 // a towel over a peg
 b.tube([[-1.32,1.52,1.02],[-1.22,1.53,1.02]],.014,M.oak);b.box(.022,.50,.34,M.blue,-1.255,1.29,1.02,null,.008);b.box(.018,.32,.33,M.blue,-1.285,1.38,1.02,null,.008);b.box(.024,.035,.341,M.cloth,-1.255,1.09,1.02,null,.004);
}
const made=new Map();
