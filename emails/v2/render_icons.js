// Renders ../icons/*.svg to assets/icon-<name>-{g,w,k}.png (gold / white / black), 144x144 transparent.
const {chromium}=require('playwright');const fs=require('fs');const path=require('path');
const V={g:'#8E7E57',w:'#FFFFFF',k:'#000000'};
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:144,height:144},deviceScaleFactor:1});
const dir=path.join(__dirname,'..','icons');
for(const f of fs.readdirSync(dir).filter(f=>f.endsWith('.svg'))){
  const src=fs.readFileSync(path.join(dir,f),'utf8');
  for(const [k,c] of Object.entries(V)){
    await p.setContent(`<body style="margin:0;background:transparent">${src.split('#8E7E57').join(c)}</body>`);
    await p.screenshot({path:path.join(__dirname,'assets',f.replace('.svg','')+'-'+k+'.png'),omitBackground:true,clip:{x:0,y:0,width:144,height:144}});
  }
}
await b.close()})()
