"""Rebuild the original synthesized string-crossing exercise from its note sequence."""
from array import array
import json
import math
from pathlib import Path
import subprocess
import sys
import tempfile
import wave

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'runner/engine'))
from export_tab import write_outputs

TUNING = [64, 59, 55, 50, 45, 40]
GRIPS = [[(4, 2),(2, 0)],[(3, 0)],[(1, 2)],[(2, 3)],[(5, 2),(3, 2)],[(1, 3)],
         [(2, 1)],[(4, 4)],[(5, 0),(1, 0)],[(3, 2)],[(2, 3)],[(1, 2)],
         [(6, 3),(2, 0)],[(3, 4)],[(1, 3)],[(4, 2)],[(5, 2),(1, 2)],[(2, 3)],
         [(3, 4)],[(1, 0)],[(4, 2),(2, 0)],[(3, 0)],[(2, 3)],[(1, 0)]]
TITLE = 'String-crossing study'
ARTIST = 'Synthesized exercise'
DEMO = 'practice001'
SECONDS = 12
RATE = 24000


def write_json(path, obj):
    path.write_text(json.dumps(obj, indent=2, ensure_ascii=False)+'\n')


def make():
    assets = ROOT/'public'
    data = assets/'data'
    media = assets/'media'
    exports = assets/'songs'/DEMO
    share = assets/'share'
    for path in (data,media,exports,share):
        path.mkdir(parents=True,exist_ok=True)
    events = []
    samples = [0.0] * (SECONDS * RATE)
    filters = []
    for fret in range(7):
        filters.append(f'drawbox=x={110 + fret*120}:y=120:w=2:h=300:c=0x83796b:t=fill')
    for string in range(6):
        filters.append(f'drawbox=x=110:y={120 + string*60}:w=722:h=2:c=0xd5cbb9:t=fill')
    for index,grip in enumerate(GRIPS):
        onset = index * .5
        notes = []
        for string,fret in grip:
            pitch = TUNING[string-1] + fret
            notes.append(dict(string=string, fret=fret, pitch=pitch, start=onset, end=onset+.45,
                              velocity=80, strength=1.0))
            filters.append(f"drawbox=x={94 if fret==0 else 110+fret*120-70}:y={108+(string-1)*60}:"
                           f"w=23:h=25:c=0xd8ad71:t=fill:enable='between(t,{onset:g},{onset+.449:g})'")
            freq = 440 * 2**((pitch-69)/12)
            for i in range(int(.47*RATE)):
                t = i/RATE
                value = sum(math.sin(2*math.pi*freq*t*h)*math.exp(-t*(4+h))/(h*h) for h in range(1,6))
                samples[round(onset*RATE)+i] += value * min(1,t/.006,max(0,(.47-t)/.05))*.28
        events.append(dict(id=index, time=onset, measure=index//8+1, notes=notes))
    with tempfile.TemporaryDirectory() as tmp:
        wav = Path(tmp)/'exercise.wav'
        with wave.open(str(wav),'wb') as audio:
            audio.setparams((1,2,RATE,len(samples),'NONE','NONE'))
            pcm = array('h',(round(32767*s) for s in samples))
            if sys.byteorder!='little':
                pcm.byteswap()
            audio.writeframes(pcm.tobytes())
        video = media/'performance.mp4'
        subprocess.run(['ffmpeg','-nostdin','-loglevel','error','-y','-f','lavfi','-i',
            f'color=c=0x302d28:s=960x540:r=24:d={SECONDS}','-i',str(wav),'-vf',','.join(filters),
            '-map_metadata','-1','-pix_fmt','yuv420p','-c:v','libx264','-preset','veryfast','-crf','19',
            '-c:a','aac','-b:a','96k','-movflags','+faststart','-shortest',str(video)],check=True)
        subprocess.run(['ffmpeg','-nostdin','-loglevel','error','-y','-i',str(video),'-frames:v','1',
                        '-map_metadata','-1',str(media/'poster.jpg')],check=True)
        subprocess.run(['ffmpeg','-nostdin','-loglevel','error','-y','-i',str(video),'-frames:v','1',
                        '-vf','scale=1200:676,crop=1200:630','-map_metadata','-1',str(share/(DEMO+'.jpg'))],check=True)
    measures=[dict(number=n+1,start=n*4,end=(n+1)*4) for n in range(3)]
    write_json(data/'score.json',dict(title=TITLE,artist=ARTIST,source=None,duration=SECONDS,setup='Standard tuning',
        stringLabels=['e','B','G','D','A','E'],stringNames=['E (s1)','B (s2)','G (s3)','D (s4)','A (s5)','E (s6)'],
        groupLabel='Passage',sections=[dict(name='Study',start=0)],measures=measures,events=events))
    write_json(data/'decisions.json',dict(model=None,results=[],complete=False,notice='This synthesized exercise uses known fingerings.'))
    write_json(data/'generation-cost.json',dict(syntheticDemo=True))
    write_json(data/'songs.json',[dict(id=DEMO,title=TITLE,artist=ARTIST,data='/data',video='/media/performance.mp4',
        poster='/media/poster.jpg',durationSeconds=SECONDS,syntheticDemo=True)])
    write_outputs(exports,TITLE,ARTIST,'Original synthetic exercise',events,TUNING,0,22)
    tab = exports/'tab.txt'
    tab.write_text(tab.read_text().rstrip()+'\n')


if __name__=='__main__':
    make()
