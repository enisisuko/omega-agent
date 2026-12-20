"""Movable edit: temporarily receive the two licensed MP3 download links 
in a NaCl box addressed to this one build. No store for URLs, no secret logs."""
import os,time,sys,json,base64,urllib.request,urllib.parse
from pathlib import Path
from nacl.public import PrivateKey,PublicKey,Box
from nacl.encoding import HexEncoder
from nacl.exceptions import CryptoError
tmp=Path(os.environ['RUNNER_TEMP'])/'score-key'
if sys.argv[1]=='open':
    sk=PrivateKey.generate()
    with open(tmp,'xb') as f:
        os.chmod(tmp,0o600)
        f.write(bytes(sk))
    public=sk.public_key.encode(HexEncoder).decode()
    Path('channel.txt').write_text(public)
    with open(os.environ['GITHUB_OUTPUT'],'a') as f: print('pub='+public,file=f)
else:
    sk=PrivateKey(tmp.read_bytes())
    tmp.unlink()
    owner='enisisuko/omega-agent'
    channel=sk.public_key.encode(HexEncoder).decode()
    msg=None
    for j in range(100):
        try:
            url='https://api.github.com/repos/'+owner+'/contents/yinsu-film/audio.box?ref=film%2Fyinsu-20261220'
            with urllib.request.urlopen(url,timeout=12) as r: data=json.load(r)
            payload=base64.b64decode(data['content']).decode().strip()
            peer,encrypted=payload.split('.')
            msg=Box(sk,PublicKey(peer.encode(),encoder=HexEncoder)).decrypt(bytes.fromhex(encrypted))
            break
        except Exception: time.sleep(12)
    if not msg: sys.exit('No envelope addressed to this build')
    items=json.loads(msg)
    assert len(items)==2
    for i,src in enumerate(items):
        p=urllib.parse.urlparse(src)
        assert p.scheme=='https' and p.hostname=='suno-data-uploads.s3.amazonaws.com' and p.path.startswith('/studio/uploads/') and p.path.endswith('.mp3')
        try:
            with urllib.request.urlopen(src,timeout=90) as r: audio=r.read(18000000)
            assert len(audio)>100000
            Path('score%d.mp3'%i).write_bytes(audio)
        except Exception: sys.exit('Source expired or unavailable')
