// Static 5.0 target data: 44 stations, SAMPLED target heights, calibrated grid.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const ctx={};vm.createContext(ctx);
vm.runInContext(fs.readFileSync('web/dashu5data.js','utf8')+';globalThis.D=JSON.stringify(Dashu5Data)',ctx);
const D=JSON.parse(ctx.D);
assert.equal(D.scale,.75);assert.equal(D.peak,213);
assert.deepEqual(D.bounds,{westEdge:-2460,east:1420,north:-1160,limit:900});
assert.equal(D.stations.length,44);
assert.deepEqual(D.stations.slice(13,20).map(s=>s.name),['山塝','北山塝','月季园','山冲','银杏路','塘稍小郢','苇荡渔音']);
assert.deepEqual([D.stations[0].H,D.stations[5].H,D.stations[11].H,D.stations[22].H],[35.0,213.0,211.0,38.0]);
assert.equal(Math.min(...D.stations.map(s=>s.H)),29.4);
assert.equal(Math.max(...D.stations.map(s=>s.H)),213.0);
assert.equal(D.stations[5].x,-38.6);assert.equal(D.stations[5].z,1.0);
const H=D.height;assert.equal(H.length,61);assert.equal(H[0].length,101);
assert.equal(Math.min(...H.flat()),22.42);assert.equal(Math.max(...H.flat()),213);
function sample(x,z){const u=(x+2460)/3880*100,v=(z+1160)/2060*60,i=Math.min(99,Math.floor(u)),j=Math.min(59,Math.floor(v)),a=u-i,b=v-j;return H[j][i]*(1-a)*(1-b)+H[j][i+1]*a*(1-b)+H[j+1][i]*(1-a)*b+H[j+1][i+1]*a*b;}
for(const s of D.stations)assert.ok(Math.abs(sample(s.x,s.z)-s.H)<.06,s.name+' H mismatch');
assert.equal(H[33][62],213);assert.equal(H[33][63],213);
assert.equal(D.roads.length,254);assert.equal(D.roads.filter(r=>r.kind==='steps').length,13);
assert.equal(D.lakes.length,29);
assert.equal(D.zooBoundary.length,64);
assert.equal(D.stations[21].x,648.44);assert.equal(D.stations[21].z,455.03);
let za=0;for(let i=1;i<D.zooBoundary.length;i++)za+=D.zooBoundary[i-1][0]*D.zooBoundary[i][1]-D.zooBoundary[i][0]*D.zooBoundary[i-1][1];
assert.ok(Math.abs(za/2)>250000&&Math.abs(za/2)<350000,'zoo boundary area');
const link=D.roads.find(r=>r.kind==='ring');let m=0;for(let i=1;i<link.pts.length;i++)m+=Math.hypot(link.pts[i][0]-link.pts[i-1][0],link.pts[i][1]-link.pts[i-1][1]);
assert.ok(m>3050&&m<3070,'ring '+m);
assert.ok(D.roads.some(r=>r.kind==='spur'));
console.log('PASS Dashu 5.0 target data: 44 stations, height grid, 254 roads, 29 lakes, 0.75x');
