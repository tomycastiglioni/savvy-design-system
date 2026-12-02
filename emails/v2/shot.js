// node shot.js <n...>  -> nurture-N-preview.png (light) and nurture-N-preview-dark.png (prefers-color-scheme: dark)
const {chromium}=require('playwright');const path=require('path');
(async()=>{const b=await chromium.launch();
for(const n of process.argv.slice(2)){
  for(const scheme of ['light','dark']){
    const ctx=await b.newContext({viewport:{width:700,height:900},deviceScaleFactor:1.5,colorScheme:scheme});
    const p=await ctx.newPage();
    await p.goto('file://'+path.join(__dirname,`nurture-${n}.html`));await p.waitForTimeout(600);
    await p.screenshot({path:path.join(__dirname,`nurture-${n}-preview${scheme==='dark'?'-dark':''}.png`),fullPage:true});
    await ctx.close();
  }
}
await b.close()})()
