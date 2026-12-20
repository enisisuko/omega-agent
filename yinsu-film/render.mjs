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
const probe=file=>JSON.parse(execFileSync('ffprobe',['-v','error','-show_format','-show_streams','-of','json',file]))
const readFloats=f=>{const b=readFileSync(f);return new Float32Array(b.buffer,b.byteOffset,b.byteLength/4)}
const raw=['-f','f32le','-ar','48000','-ac','2']
const count=420*48000*2
if(existsSync('mix/score.flac')){
 run('node','fx.mjs')
 ff('-i','mix/score.flac',...raw,'music.f32')
 const score=readFloats('music.f32'),fx=readFloats('fx.f32')
 console.log('Score samples per channel',score.length/2,'effects samples per channel',fx.length/2)
 assert(score.length===count&&fx.length===count)
 // Linear summation with a soft knee on peaks, stereo-linked gain and a one-second tail.
 let peak=0,rms=0
 for(let i=0;i<count;i+=2){
    const l=.94*score[i]+.88*fx[i],r=.94*score[i+1]+.88*fx[i+1],p=Math.max(Math.abs(l),Math.abs(r))
    const k=(p>.73?(.73+.13*Math.tanh((p-.73)/.13))/p:1)*Math.min(1,(count-i-2)/96000)
    score[i]=l*k;score[i+1]=r*k
    peak=Math.max(peak,p*k)
    rms+=(l*l+r*r)*k*k
    if((i+2)%1440000===0){console.log('RMS to',(i+2)/96000,'s', (10*Math.log10(rms/1440000)).toFixed(2));assert(rms>0.001);rms=0}
 }
 assert(peak<.861&&peak>.1)
 writeFileSync('mixed.f32',Buffer.from(score.buffer,score.byteOffset,score.byteLength))
 ff(...raw,'-i','mixed.f32','-c:a','flac','-sample_fmt','s32','mix/print.flac')
}else if(!existsSync('mix/print.flac')){
 ff('-i','../../Yinsu.mp4','-vn','-af','atrim=end_sample=20160000,asetpts=N/SR/TB','-c:a','flac','mix/print.flac')
}
console.log('Print duration',probe('mix/print.flac').streams[0].duration)
ff('-i','mix/print.flac','-af','asetpts=N/SR/TB','-c:a','aac','-b:a','256k','-ar','48000','track.m4a')
const sound=probe('track.m4a').streams[0]
console.log('Sound duration',sound.duration,'channels',sound.channels,'frames',sound.nb_frames)
assert(Math.abs(+sound.duration-420)<.025)
let list=''
for(let a=0;a<420;a+=30){
 let file='segment'+a+'.mp4'
 if(!existsSync(file)||process.env.REBUILD==='1')run('node','timeline.mjs','strip',String(a),String(a+30))
 list+="file '"+file+"'\nduration 30.000\n"
}
writeFileSync('reel.txt',list)
ff('-f','concat','-safe','0','-i','reel.txt','-map','0:v:0','-an','-c:v','copy','reel.mp4')
const picture=probe('reel.mp4').streams[0]
console.log('Reel duration',picture.duration,picture.nb_frames,picture.avg_frame_rate)
ff('-i','reel.mp4','-i','track.m4a','-map','0:v:0','-map','1:a:0','-c','copy','-movflags','+faststart','-metadata','title=引素｜推开这扇门','-metadata','artist=引素','output/Yinsu.mp4')
let p=probe('output/Yinsu.mp4')
console.log('Mux duration',p.format.duration,...p.streams.map(s=>s.codec_name+' '+s.duration+'s @'+s.start_time))
assert(Math.abs(+p.format.duration-420)<.05)
let v=p.streams.find(x=>x.codec_type==='video'),a=p.streams.find(x=>x.codec_type==='audio')
assert(v.width===1920&&v.height===1080&&+v.nb_frames===420*fps&&a.channels===2)
assert(Math.abs(+v.duration-420)<.05&&Math.abs(+a.duration-420)<.05)
console.log('Verified',p.format.size,'bytes',v.nb_frames,'frames',a.sample_rate,'Hz')
for(let f of ['PartStudio.html','StudioPuzzle.html','trace.json','NOTES.md'])copyFileSync(f,'output/'+f)
ff('-ss','21.75','-i','output/Yinsu.mp4','-frames:v','1','-q:v','1','output/Yinsu-cover.jpg')
run('ffmpeg','-hide_banner','-nostats','-i','output/Yinsu.mp4','-vf','blackdetect=d=0.8:pix_th=0.03','-af','silencedetect=n=-55dB:d=2,volumedetect','-f','null','-')
