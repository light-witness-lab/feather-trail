// Rebuild only the survey block, without a runtime API call. See SOURCES.md.
// © OpenStreetMap contributors, ODbL https://www.openstreetmap.org/copyright
import fs from 'node:fs';
import assert from 'node:assert/strict';
const input=JSON.parse(fs.readFileSync(process.argv[2],'utf8'));
assert(!input.remark && input.osm3s?.timestamp_osm_base);
function points(id){
  const way=input.elements.find(e=>e.type==='way'&&e.id===id);
  assert(way?.geometry,'Missing way '+id);
  return way.geometry;
}
const [west,east]=points(471587970);
const plane=p=>[(p.lon-east.lon)*94915,(east.lat-p.lat)*110875];
const [dx,dz]=plane(west),len=Math.hypot(dx,dz),c=-dx/len,s=dz/len;
assert(Math.abs(len-500)<5);
function project(p){
  const [x,z]=plane(p);
  return [Math.round(5+x*c-z*s),Math.round(20+x*s+z*c)];
}
function section(id,start,end){
  const line=points(id),a=line.findIndex(p=>p&&project(p).every((n,i)=>Math.abs(n-start[i])<=3));
  const b=line.findIndex(p=>p&&project(p).every((n,i)=>Math.abs(n-end[i])<=3));
  assert(a>=0&&b>a&&line.slice(a,b+1).every(Boolean),'Check topology for '+id);
  return line.slice(a,b+1).map(project);
}
const survey={
  weir:[project(west),project(east)],
  riverBridge:points(900949129).map(project),
  levee:section(563137246,[-41,-999],[207,-683]),
  canalBridge:[...points(1157968549).map(project),project(points(563137252).at(-1))],
  towpath:section(563137256,[60,-112],[207,-683]),
  east:section(563137254,[312,-620],[196,249]),
  downstream:section(293642201,[5,-125],[-87,-1072]),
  channel:section(243273765,[10,-70],[-167,-1124]),
  canal:section(384282944,[120,-74],[332,-738])
};
assert.deepEqual(survey.riverBridge[1],survey.levee[0]);
assert.deepEqual(survey.levee.at(-1),survey.towpath.at(-1));
assert.deepEqual(survey.canalBridge.at(-1),survey.east[0]);
const file=new URL('../web/heng.js',import.meta.url);
const src=fs.readFileSync(file,'utf8'),block=/  const survey=\{[\s\S]*?\n  \};/;
assert(block.test(src));
const data='  const survey={\n'+Object.entries(survey).map(([k,v])=>'    '+k+':'+JSON.stringify(v)).join(',\n')+'\n  };';
if(process.argv.includes('--check'))assert.equal(src.match(block)[0],data);
else fs.writeFileSync(file,src.replace(block,data));
console.log(data);
