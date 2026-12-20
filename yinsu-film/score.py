"""Acquire the two commissioned tracks, without storing signed links or user tokens."""
from pathlib import Path
import subprocess as sp, re, html, sys
import urllib.request
ids = ['2c1a7066-b2b2-4169-8dc6-00a9fdc4ca9e','027823c7-420f-4cb1-a17a-24546fa3dd59']
def get(url):
    with urllib.request.urlopen(url, timeout=70) as f: return f.read(20_000_000)
def length(p):
    return float(sp.check_output(['ffprobe','-loglevel','error','-show_entries','format=duration','-of','csv=p=0',str(p)]))
def get_song(i, uid):
    p=Path('score%d.mp3'%i)
    if p.exists(): return length(p)
    urls=[]
    try:
        page=html.unescape(get('https://suno.com/song/'+uid).decode()).replace('\\/','/')
        urls=re.findall('https://cdn[0-9]+\\.suno\\.(?:ai|com)/'+uid+'\\.mp3',page)
    except Exception: pass
    # Public playback objects only, for the two tracks made and licensed for this film.
    urls.append('https://cdn1.suno.ai/'+uid+'.mp3')
    for url in dict.fromkeys(urls):
        try:
            data=get(url)
            if len(data)>100000:
                p.write_bytes(data)
                return length(p)
        except Exception as e: print('track', i, type(e).__name__,getattr(e,'code',None))
    raise ValueError('Place authorized MP3 at '+str(p))
for i,uid in enumerate(ids):
    secs=get_song(i,uid)
    print('Track',i,'seconds',secs,flush=True)
    assert abs(secs-[214.96,209.28][i])<1.5
