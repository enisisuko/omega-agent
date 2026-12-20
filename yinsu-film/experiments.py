"""Minimal public demos for the film. No training, no remote model code, no production data."""
from pathlib import Path
import subprocess as sp, json,os,hashlib,zipfile
def download(url,path,sha=None):
    sp.run(['curl','--retry','2','-fsSL','-o',str(path),url],check=True)
    if sha:
        with open(path,'rb') as f: assert hashlib.file_digest(f,'sha256').hexdigest()==sha
root=Path('scene/scripts')
root.mkdir(exist_ok=True,parents=True)
for f in ['run_simulation_tests.py','_skill_utils.py']:
    download('https://raw.githubusercontent.com/enisisuko/onewordgame/f84fe35a728e06837094c63d6cf85365664aab09/.cursor/skills/labeled-gaussian-game-generator/scripts/'+f,root/f)
sp.run(['python',str(root/'run_simulation_tests.py')],check=True)
z=json.loads(Path('scene/test-results/simulation-report.json').read_text())
print('ROOM',next(r for r in z['simulations'] if r['caseId']=='room_puzzle')['solvability'],flush=True)
import torch
from transformers import AutoTokenizer,AutoModelForCausalLM
torch.set_num_threads(min(4,os.cpu_count()))
archive='persona.zip'
download('https://github.com/enisisuko/xiaosu-1b/releases/download/v1.0.0/xiaosu-persona-1b-bf16-v1.zip',archive,'d624422a8dc8096740e7a9e0f16a9ce6c99f9394623a6a9b95796fc3dc2dba7e')
with zipfile.ZipFile(archive) as z:
    z.extractall('persona')
modeldir=next(Path('persona').rglob('config.json')).parent
tok=AutoTokenizer.from_pretrained(modeldir,local_files_only=True,trust_remote_code=False)
model=AutoModelForCausalLM.from_pretrained(modeldir,local_files_only=True,dtype=torch.float32,use_safetensors=True,trust_remote_code=False).eval()
print('PARAMETERS',sum(v.numel() for v in model.parameters()),flush=True)
for q in ['用一句短诗，写一扇还没打开的门。只写一句，不超过二十个字。','把六个孔改成八个孔。还需要向我确认什么？用一句简短的中文回答。','请用一句话邀请一个年轻的工程师和你一起创造。']:
    prompt=tok.apply_chat_template([{'role':'user','content':q}],tokenize=False,add_generation_prompt=True,enable_thinking=False)
    inputs=tok(prompt,add_special_tokens=False,return_tensors='pt')
    with torch.inference_mode(): gen=model.generate(**inputs,max_new_tokens=96,do_sample=False)
    print('SAMPLE',json.dumps([q,tok.decode(gen[0,inputs.input_ids.shape[1]:],skip_special_tokens=True)],ensure_ascii=False),flush=True)
