const { chromium } = require('playwright'); const fs=require('fs'), path=require('path'), {execSync}=require('child_process');
const out='/home/user/svg-chat/test-niches/videos', tmp='/tmp/claude-0/s/155142793471/scratchpad/rec', sfx=path.resolve(__dirname,'sfx');
fs.mkdirSync(tmp,{recursive:true});
(async()=>{
  const b=await chromium.launch();
  for(const id of (process.argv[2]||'C1,C2,C3,C4,C5,K1,K2,K3,K4,K5').split(',')){
    const ctx=await b.newContext({viewport:{width:720,height:1280},recordVideo:{dir:tmp,size:{width:720,height:1280}}});
    const tc=Date.now(); const p=await ctx.newPage();
    await p.goto('file://'+path.resolve(__dirname,'player.html')+'?v='+id);
    await p.waitForFunction('window.__done===true',null,{timeout:90000});
    await p.waitForTimeout(400);
    const t0=await p.evaluate('performance.timeOrigin+t0'), end=await p.evaluate('window.__end'), ev=await p.evaluate('window.__events');
    const off=Math.max(0,(t0-tc)/1000-0.15), shift=(t0-tc)/1000-off, dur=end+0.35;
    const v=p.video(); await ctx.close(); const raw=await v.path();
    fs.writeFileSync(`${tmp}/${id}.json`,JSON.stringify(ev));
    execSync(`ffmpeg -y -loglevel error -ss ${off.toFixed(2)} -i "${raw}" -t ${dur.toFixed(2)} -vf "fps=30,format=yuv420p" -c:v libx264 -preset medium -crf 20 -an "${tmp}/${id}-v.mp4"`);
    execSync(`python3 "${__dirname}/mix.py" "${tmp}/${id}.json" ${shift.toFixed(3)} ${dur.toFixed(2)} "${tmp}/${id}.wav" "${sfx}"`);
    const name=`video-${id[0]==='K'?'createurs':'coachs'}-${id}.mp4`;
    execSync(`ffmpeg -y -loglevel error -i "${tmp}/${id}-v.mp4" -i "${tmp}/${id}.wav" -c:v copy -c:a aac -b:a 160k -shortest -movflags +faststart "${out}/${name}"`);
    console.log(id,'ok',dur.toFixed(1)+'s',ev.length,'événements');
  }
  await b.close();
})();
