// run with: node --test
const test=require('node:test'), assert=require('node:assert'),
      fs=require('node:fs'), path=require('node:path'), vm=require('node:vm');

// returns [idLead, gap, leader speed] of each exported vehicle
function exportedLeaders(uList,isRing){
  const c={console:{log(){}}, time:1, dt:0.1, dt_traj:0.2};
  vm.createContext(c);
  vm.runInContext(fs.readFileSync(path.join(__dirname,'../js/road.js'),
    'utf8'),c);
  const n=uList.length;
  c.road0={isRing, roadLen:1000, exportString:'', veh:uList.map((u,i)=>(
    {id:10+i, u, v:0, lane:0, speed:20+i, dvdt:0, acc:0, len:5,
     iLead:(i+n-1)%n}))};
  vm.runInContext('road.prototype.updateExportString.call(road0)',c);
  return c.road0.exportString.trim().split('\n')
    .map(line=>line.split('\t').slice(8).map(Number));
}

test('ring: gap of the front vehicle across the periodic boundary',()=>{
  assert.deepStrictEqual(exportedLeaders([900,100],true),
    [[11,195,21],[10,795,20]]);
});

test('ring: vehicle that has just passed the end of the road',()=>{
  // order in veh is still the one before u was wrapped
  assert.deepStrictEqual(exportedLeaders([2,990],true),
    [[11,983,21],[10,7,20]]);
});

test('ring: single vehicle follows itself',()=>{
  assert.deepStrictEqual(exportedLeaders([300],true),[[10,995,20]]);
});

test('open road: the front vehicle has no leader',()=>{
  assert.deepStrictEqual(exportedLeaders([900,100],false),
    [[-1,10000,20],[10,795,20]]);
});
