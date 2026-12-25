// run with: node --test
const test=require('node:test'), assert=require('node:assert'),
      fs=require('node:fs'), path=require('node:path'), vm=require('node:vm');

function load(vehs,isRing){
  const c={downloadActive:false, console};
  vm.createContext(c);
  vm.runInContext(fs.readFileSync(path.join(__dirname,
    '../js/stationaryDetector.js'),'utf8'),c);
  let id=200;
  const veh=(u,speed)=>({id:id++, u, speed, isRegularVeh:()=>true});
  const road={roadLen:1000, nLanes:3, isRing, veh:vehs.map(a=>veh(...a)),
    findLeaderAt(u){return this.veh.filter(v=>v.u>u).pop()||{id:-1,speed:0};},
    // as in road.js, the dummy follower is a new vehicle with a new id
    findFollowerAt(u){return this.veh.find(v=>v.u<u)||veh(0,0);}};
  return {road, Detector:vm.runInContext('stationaryDetector',c)};
}

function count(vehs,uDet,isRing){
  const {road,Detector}=load(vehs,isRing);
  const det=new Detector(road,uDet,60);
  for(const v of road.veh){v.u=(v.u+v.speed)%(isRing ? 1000 : Infinity);}
  road.veh.sort((a,b)=>b.u-a.u);
  det.update(1,1);
  det.update(2,1);
  return det.vehCount;
}

test('vehicles passing in the same time step are all counted',()=>{
  for(const uDet of [200,800]){
    assert.strictEqual(count([[uDet-5,10],[uDet-6,10],[uDet-7,10]],uDet),3);
  }
});

test('no count without a passing vehicle',()=>{
  assert.strictEqual(count([[900,1]],800),0);
});

test('passage across the periodic boundary of a ring',()=>{
  assert.strictEqual(count([[995,10]],2,true),1);
});
