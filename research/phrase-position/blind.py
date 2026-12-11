"""Estimate physical fretting-hand position from silent, unmarked source clips."""
import argparse
import base64
import concurrent.futures
import hashlib
import json
import math
import os
from pathlib import Path
import random
import subprocess
import time
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen

ROOT = Path(__file__).resolve().parent
ENDPOINT = 'https://openrouter.ai/api/alpha/decisions'
MODEL = 'google/gemini-decision-1'
REGIONS = dict(zip('ABCDEFGH', [(1, 3), (4, 6), (7, 9), (10, 12), (13, 15),
                                  (16, 18), (19, 21), (22, 24)]))
STATE = ("Silent source video of a guitar performance. Estimate the location of the "
         "fretting hand from the video alone. Locate the nut and body, track physical "
         "fret wires, and follow the hand touching the strings on the neck. The nut is "
         "position zero. Count toward the body. Ignore the plucking hand and any displayed "
         "sheet music, tablature, captions, diagrams or text. Examine the frames on either "
         "side of the target for stability or movement across positions.")
LABELS = {k: f'frets {v[0]} through {v[1]}' for k, v in REGIONS.items()}
LABELS['unclear'] = 'the hand or fret location cannot be determined reliably'
QUESTION = ("At {offset:.3f} seconds from the start of this clip, which range contains "
            "the center of the fretting fingertips on the neck? A hand position can "
            "coexist with a sounding open string. Select unclear when camera angle, "
            "motion, cropping, or insufficient neck landmarks prevent locating the hand. "
            + ' | '.join(f'{k} = {v}' for k, v in LABELS.items()))

def save(path, value):
    temp = path.with_suffix('.tmp')
    temp.write_text(json.dumps(value, separators=(',', ':'), allow_nan=False))
    temp.replace(path)

def clip(source, start, path):
    if not path.exists():
        tmp = path.with_suffix('.tmp.mp4')
        subprocess.run(['ffmpeg', '-loglevel','error','-nostdin','-y','-ss',str(start),
                        '-i',str(source),'-t','6.5','-map','0:v:0','-an','-sn',
                        '-vf',"fps=20,scale='min(1120,iw)':-2",'-c:v','libx264',
                        '-threads','2','-preset','veryfast','-crf','19','-movflags',
                        '+faststart',str(tmp)],check=True)
        tmp.replace(path)
    raw = path.read_bytes()
    return hashlib.sha256(raw).hexdigest(), 'data:video/mp4;base64,' + base64.b64encode(raw).decode()

def query(question, url):
    body = {'model': MODEL, 'state':[STATE, {'type':'video_url','video_url':{'url':url}}],
            'questions':{'answer':{'type':'choice','instructions':question,
                                   'criteria':dict.fromkeys(LABELS)}}}
    req = Request(ENDPOINT, data=json.dumps(body).encode(), headers={
        'Authorization':'Bearer '+os.environ['OPENROUTER_API_KEY'],'Content-Type':'application/json'})
    for attempt in range(8):
        try:
            with urlopen(req,timeout=150) as r:
                return json.load(r)
        except HTTPError as exc:
            if exc.code not in [408,429,500,502,503,504] or attempt == 7:
                raise RuntimeError(f'provider HTTP {exc.code}: {exc.read().decode()[:400]}') from exc
            delay=float(exc.headers.get('Retry-After') or 0)
        except (TimeoutError,ConnectionError,URLError):
            if attempt == 7: raise
            delay = 0
        time.sleep(max(delay, min(2**attempt,20))+random.random())

def infer(row, start, evidence, dest):
    began = time.monotonic()
    digest, url = evidence
    question = QUESTION.format(offset=row['time'] - start)
    cache = dest / 'calls' / f"{row['id']}.json"
    if cache.exists():
        record = json.loads(cache.read_text())
        assert (record['sha256'],record['question'],record['state']) == (digest,question,STATE)
    else:
        response = query(question,url)
        record = {'sha256':digest,'state':STATE,'question':question,'response':response,
                  'requestSeconds':time.monotonic()-began}
        save(cache,record)
    r=record['response']
    a=r['answers']['answer']
    p=a['probabilities']
    assert set(p)==set(LABELS) and abs(sum(p.values())-1)<.001
    interval=REGIONS.get(a['choice'])
    return {**row,'start':start,'offset':row['time']-start,'choice':a['choice'],
            'range':interval,'center':sum(interval)/2 if interval else None,
            'probabilities':p,'confidence':a['confidence'],'unclearProbability':p['unclear'],
            'requestId':r.get('id'),'costUSD':r['usage'].get('cost'),
            'requestSeconds':record['requestSeconds']}

def run(source, events_file, dest, workers):
    began=time.monotonic()
    dest.mkdir(parents=True,exist_ok=True)
    for sub in ('clips','calls'): (dest/sub).mkdir(exist_ok=True)
    events=json.loads(events_file.read_text())
    if isinstance(events,dict): events=events['events']
    targets=[{'id':e['id'],'time':e['time']} for e in events]
    assert len({r['id'] for r in targets}) == len(targets)
    groups={}
    for r in targets:
        start=max(0,6*math.floor(r['time']/6)-.25)
        groups.setdefault(start,[]).append(r)
    source_key={'file':str(source.resolve()),'size':source.stat().st_size,
                'mtimeNs':source.stat().st_mtime_ns,'pipeline':'unmarked-native-20fps-v1'}
    fingerprint=dest/'input.json'
    if fingerprint.exists(): assert json.loads(fingerprint.read_text())==source_key
    else: save(fingerprint,source_key)
    save(dest/'bins.json',REGIONS)
    results=[]
    with concurrent.futures.ThreadPoolExecutor(workers) as pool:
        pending=[]
        for start,rows in groups.items():
            evidence=clip(source,start,dest/'clips'/f'{start}.mp4')
            for row in rows:
                pending.append(pool.submit(infer,row,start,evidence,dest))
        for task in concurrent.futures.as_completed(pending):
            results.append(task.result())
            if len(results)%50==0: print('completed',len(results),flush=True)
    results.sort(key=lambda r:r['time'])
    save(dest/'positions.json',results)
    save(dest/'run.json',{'requests':len(results),'sumKnownUSD':sum(r['costUSD'] or 0 for r in results),
                          'missingReceipts':sum(r['costUSD'] is None for r in results),
                          'elapsedSeconds':time.monotonic()-began,'model':MODEL})
    print((dest/'run.json').read_text(),flush=True)

if __name__=='__main__':
    p=argparse.ArgumentParser()
    p.add_argument('source',type=Path)
    p.add_argument('events',type=Path)
    p.add_argument('slug')
    p.add_argument('--workers',type=int,default=16)
    a=p.parse_args()
    run(a.source,a.events,ROOT/a.slug,a.workers)
