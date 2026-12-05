const { chromium } = require('playwright'); const fs=require('fs'), path=require('path'), {execSync}=require('child_process');
const out='/home/user/svg-chat/test-niches/videos', tmp='/tmp/claude-0/s/155142793471/scratchpad/rec';
fs.mkdirSync(tmp,{recursive:true});
(async()=>{
  const b=await chromium.launch();
  for(const id of (process.argv[2]||'C1,C2,C3,C4,C5').split(',')){
    const ctx=await b.newContext({viewport:{width:720,height:1280},recordVideo:{dir:tmp,size:{width:720,height:1280}}});
    const tc=Date.now(); const p=await ctx.newPage();
    await p.goto('file://'+path.resolve(__dirname,'player.html')+'?v='+id);
    await p.waitForFunction('window.__done===true',null,{timeout:90000});
    await p.waitForTimeout(500); const t0=await p.evaluate('performance.timeOrigin+t0'), tot=await p.evaluate('window.__total'); const off=Math.max(0,(t0-tc)/1000-0.15);
    const v=p.video(); await ctx.close(); const raw=await v.path();
    
    execSync(`ffmpeg -y -loglevel error -ss ${off.toFixed(2)} -i "${raw}" -t ${(tot+0.4).toFixed(2)} -f lavfi -i anullsrc=r=44100:cl=stereo -vf "fps=30,format=yuv420p" -c:v libx264 -preset medium -crf 20 -c:a aac -shortest -movflags +faststart "${out}/video-${id[0]==='K'?'createurs':'coachs'}-${id}.mp4"`);
    console.log(id,'ok');
  }
  await b.close();
})();
