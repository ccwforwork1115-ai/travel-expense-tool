// 道路路線測試：以真實 Valhalla／OSRM 伺服器驗證汽車、機車、多點路線及 OSRM 備援（需要網路）。
// 執行：node tests/verify-route.cjs
const fs=require('fs'),vm=require('vm'),assert=require('assert');
const src=fs.readFileSync(process.argv[2]||require('path').join(__dirname,'..','app.js'),'utf8');
const start=src.indexOf('async function json(url)'),geo=src.indexOf('async function geocode('),from=src.indexOf('function shortest('),to=src.indexOf('function misc(');
const code=src.slice(start,geo)+src.slice(from,to);
const realFetch=fetch;let urls=[];
const ctx={AbortSignal,console,encodeURIComponent,JSON,Error,fetch:(u,o)=>{urls.push(u);return ctx.mode==='valhallaDown'&&u.includes('valhalla')?Promise.reject(Error('down')):realFetch(u,o);}};
vm.createContext(ctx);vm.runInContext(code,ctx);
const school={lat:23.527423466624814,lon:120.42012620331278},dest={lat:23.46692841347943,lon:120.24849426210197},mid={lat:23.5753,lon:120.3048};
const near=(c,p)=>Math.abs(c[0]-p.lon)<0.01&&Math.abs(c[1]-p.lat)<0.01;
(async()=>{
 for(const scooter of [false,true]){urls=[];const r=await ctx.route([school,dest],scooter);const c=r.geometry.coordinates;
  console.log(scooter?'機車':'汽車',(r.distance/1000).toFixed(1),'km |',r.selectionNote,'| 請求數',urls.length,'| 點數',c.length);
  assert(r.distance>15000&&r.distance<40000);assert(near(c[0],school)&&near(c.at(-1),dest));assert(urls.every(u=>u.includes('valhalla')));
  assert(r.selectionNote.startsWith('Valhalla '+(scooter?'機車':'汽車')));}
 const m=await ctx.route([school,mid,dest],false);assert(near(m.geometry.coordinates[0],school)&&near(m.geometry.coordinates.at(-1),dest));console.log('多點',(m.distance/1000).toFixed(1),'km |',m.selectionNote);
 ctx.mode='valhallaDown';urls=[];const f=await ctx.route([school,dest],false);assert(f.selectionNote.includes('OSRM 備援'));assert(urls.some(u=>u.includes('project-osrm')));console.log('備援',(f.distance/1000).toFixed(1),'km |',f.selectionNote);
 console.log('PASS');
})().catch(e=>{console.error('FAIL',e);process.exit(1);});
