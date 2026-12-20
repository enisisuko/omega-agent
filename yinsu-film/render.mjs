// Assemble linear play-out. Set REBUILD=1 for a new render of all segments.
import {execFileSync} from 'node:child_process'
import {readFileSync,writeFileSync,mkdirSync,copyFileSync,existsSync} from 'node:fs'
import assert from 'node:assert/strict'
const run=(file,...a)=>execFileSync(file,a,{stdio:'inherit'})
const ff=(...a)=>run('ffmpeg','-nostdin','-hide_banner','-loglevel','error','-y',...a)
const lines=JSON.parse(readFileSync('cues.json','utf-8')),fps=24
const time=t=>new Date(Math.round(t*1000)).toISOString().slice(11,23).replace('.',',')
assert(lines.every(([a,b,q],i)=>q.length<33&&a>=0&&b>a&&b<=(lines[i+1]?.[0]??420)))
mkdirSync('output',{recursive:true});mkdirSync('mix',{recursive:true})
writeFileSync('output/Yinsu.srt','\uFEFF'+lines.map(([a,b,text],i)=>(i+1)+'\r\n'+time(a)+' --> '+time(b)+'\r\n'+text+'\r\n\r\n').join(''))
writeFileSync('output/Yinsu-VO.txt','\uFEFF引素   /   推开这扇门\n中文旁白稿    07′00″\n\n'+lines.map(([a,b,text])=>time(a).slice(3,8)+'    '+text).join('\n\n'))
if(existsSync('mix/score.flac')){
 run('node','fx.mjs')
 ff('-i','mix/score.flac','-f','f32le','-ar','48000','-ac','2','-i','fx.f32','-filter_complex','[0:a]volume=0.94[a];[1:a]volume=0.88[b];[a][b]amix=inputs=2:duration=first:normalize=0,alimiter=limit=0.86:level=0:latency=1,afade=t=out:st=419:d=1','-c:a','flac','-ar','48000','-ac','2','mix/print.flac')
}else if(!existsSync('mix/print.flac')){
 ff('-i','../../Yinsu.mp4','-vn','-t','420','-c:a','flac','mix/print.flac')
}
let list=''
for(let a=0;a<420;a+=30){
 let file='segment'+a+'.mp4'
 if(!existsSync(file)||process.env.REBUILD==='1')run('node','timeline.mjs','strip',String(a),String(a+30))
 list+="file '"+file+"'\n"
}
writeFileSync('reel.txt',list)
ff('-f','concat','-safe','0','-i','reel.txt','-i','mix/print.flac','-map','0:v:0','-map','1:a:0','-c:v','copy','-c:a','aac','-b:a','256k','-ar','48000','-movflags','+faststart','-metadata','title=引素｜推开这扇门','-metadata','artist=引素','-t','420','output/Yinsu.mp4')
let p=JSON.parse(execFileSync('ffprobe',['-v','error','-show_format','-show_streams','-of','json','output/Yinsu.mp4']))
assert(Math.abs(+p.format.duration-420)<.05)
let v=p.streams.find(x=>x.codec_type==='video'),a=p.streams.find(x=>x.codec_type==='audio')
assert(v.width===1920&&v.height===1080&&+v.nb_frames===420*fps&&a.channels===2)
assert(Math.abs(+v.duration-420)<.05&&Math.abs(+a.duration-420)<.05)
console.log('Verified',p.format.size,'bytes',v.nb_frames,'frames',a.sample_rate,'Hz')
for(let f of ['PartStudio.html','trace.json','NOTES.md'])copyFileSync(f,'output/'+f)
ff('-ss','21.75','-i','output/Yinsu.mp4','-frames:v','1','-q:v','1','output/Yinsu-cover.jpg')
run('ffmpeg','-hide_banner','-nostats','-i','output/Yinsu.mp4','-vf','blackdetect=d=0.8:pix_th=0.03','-af','silencedetect=n=-55dB:d=2,volumedetect','-f','null','-')
