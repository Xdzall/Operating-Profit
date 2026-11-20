const fs=require('fs');
const decode=s=>s.replace(/&#x([\da-f]+);/gi,(_,x)=>String.fromCodePoint(parseInt(x,16))).replace(/&#(\d+);/g,(_,x)=>String.fromCodePoint(+x)).replace(/&amp;/g,'&').replace(/&quot;/g,'"').replace(/&lt;/g,'<').replace(/&gt;/g,'>');
const plain=s=>decode(s.replace(/<[^>]*>/g,' ')).replace(/\s+/g,' ').trim();
const num=s=>Number(plain(s).replace(/\./g,'').replace(',','.').replace(/[^\d.+-]/g,''))||0;
const tables=html=>[...html.matchAll(/<table\b[^>]*>[\s\S]*?<\/table>/g)].map(x=>x[0]);
const rows=table=>[...table.match(/<tbody>[\s\S]*?<\/tbody>/)[0].matchAll(/<tr\b([^>]*)>([\s\S]*?)<\/tr>/g)].map(x=>({attrs:x[1],cells:[...x[2].matchAll(/<td\b[^>]*>([\s\S]*?)<\/td>/g)].map(x=>x[1])}));
const compare=tables(fs.readFileSync('artifacts/ui-ux/compare-before.html','utf8'));
const pl=rows(compare[0]);
const plSide=i=>({Qty:num(pl[0].cells[i]),Sales:num(pl[1].cells[i]),Material:num(pl[2].cells[i]),Dse:num(pl[3].cells[i]),Labor:num(pl[5].cells[i]),FixedOther:num(pl[6].cells[i])});
const before=rows(compare.find(x=>x.includes('id="tbl-sebelum"'))).filter(x=>x.attrs.includes('data-row'));
const after=rows(compare.find(x=>x.includes('id="tbl-sesudah"'))).filter(x=>x.attrs.includes('data-row'));
const attr=(s,k)=>decode(s.match(new RegExp(k+'="([^"]*)"'))?.[1]||'');
const models=before.map((b,i)=>{const a=after[i];const c=b.cells;const d=a.cells;const sub=plain(c[0].match(/<div class="cell-sub">(.*?)<\/div>/)?.[1]||'');return {
 Model:plain(c[0].match(/<div class="cell-main">(.*?)<\/div>/)[1]),Product:sub.split(' ')[1]||plain(c[0]),Type:sub.split(' · ')[1]||'Lain',Series:plain(c[1]),Customer:plain(c[2]),Region:plain(c[3]),Changed:attr(b.attrs,'data-changed')==='1',
 QtyB:num(c[4]),QtyS:num(d[4]),SalesB:num(c[6]),SalesS:num(d[6]),MatB:num(c[7]),MatS:num(d[7]),DseB:num(c[8]),DseS:num(d[8]),LaborFixB:num(c[10]),LaborFixS:num(d[10]),OpB:num(c[11]),OpS:num(d[11])};});
const months=rows(compare[2]).map((x,i)=>({MonthNo:i+1,InPeriod:!x.attrs.includes('sub'),FxBase:num(x.cells[1]),FxSim:num(x.cells[2]),QtyBase:num(x.cells[3]),QtySim:num(x.cells[4]),SalesBase:num(x.cells[5]),SalesSim:num(x.cells[6]),OpBase:num(x.cells[7]),OpSim:num(x.cells[8])}));
const bridgeHtml=compare.length && fs.readFileSync('artifacts/ui-ux/compare-before.html','utf8');
const kv=[...bridgeHtml.matchAll(/<div class="kv[^>]*>\s*<span>([^<]*)<\/span><b[^>]*>(.*?)<\/b><\/div>/g)];
const Bridge={Volume:num(kv[1][2]),Price:num(kv[2][2]),ImportCharge:num(kv[3][2]),Fx:num(kv[4][2])};
const Products=Object.fromEntries(rows(compare[1]).map(x=>[plain(x.cells[0]),{DQty:num(x.cells[1]),DPrice:num(x.cells[2])/100}]));
const data=tables(fs.readFileSync('artifacts/ui-ux/data-before.html','utf8'));
const ActiveMonths=rows(data[0]).map((x,i)=>({MonthNo:i+1,FxBase:num(x.cells[1]),ImportRatio:num(x.cells[2])/100,TotalQty:num(x.cells[3]),TotalSales:num(x.cells[4]),TotalOp:num(x.cells[5])}));
fs.writeFileSync('artifacts/ui-ux/page-fixtures.json',JSON.stringify({Result:{Base:plSide(1),Sim:plSide(2),Bridge,Months:months,Models:models},Parameters:{MonthStart:1,MonthEnd:8,Products},ActiveMonths},null,2));
console.log(JSON.stringify({models:models.length,months:months.length,Products,Bridge}));
