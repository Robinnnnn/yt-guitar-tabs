"""Build phrase review inputs from a recording and an audio-only tab."""
import argparse
from concurrent.futures import ThreadPoolExecutor
from hashlib import sha256
import json
from pathlib import Path
import runpy
import subprocess
from tempfile import TemporaryDirectory
from time import monotonic

from PIL import Image, ImageDraw

from review import media_parts

HERE = Path(__file__).resolve().parent
LOCATOR = runpy.run_path(str(HERE.parent / 'phrase-position/blind.py'))


def save(path, data):
    path.write_text(json.dumps(data, indent=2, ensure_ascii=False) + '\n')


def prepare(row, root):
    started = monotonic()
    folder = root / row['id']
    folder.mkdir(exist_ok=True, parents=True)
    score = json.loads(Path(row['score']).read_bytes())
    lo, hi = row['start'], row['end']
    events = [e for e in score['events'] if lo <= e['time'] < hi]
    save(folder / 'draft.json', {'start': lo, 'end': hi, 'tuning': row['tuning'], 'events': events})
    movie = folder / 'phrase.mp4'
    subprocess.run(['ffmpeg','-v','error','-nostdin','-y','-ss',str(lo),'-i',row['video'],'-t',
                    str(hi-lo),'-map','0:v:0','-map','0:a:0','-vf',"scale='min(1280,iw)':-2",
                    '-c:v','libx264','-threads','2','-preset','veryfast','-crf','17','-c:a','aac',
                    '-movflags','+faststart',str(movie)],check=True)
    # Include context between attacks and every target instant, with labels on the original clock.
    times = sorted({round(e['time'], 3) for e in events} |
                   {round(lo + i * .35, 3) for i in range(1 + int((hi-lo-.05)/.35))})
    def frame(pair):
        index, t = pair
        jpg = folder / f'.frame-{index:03}.png'
        subprocess.run(['ffmpeg','-v','error','-nostdin','-y','-ss',str(max(0,t-lo)),'-i',str(movie),
                        '-frames:v','1','-vf',"scale='min(800,iw)':-2",'-threads','1', '-pix_fmt','rgb24',str(jpg)],check=True)
        if not jpg.exists():
            return None
        with Image.open(jpg) as original:
            im = original.convert('RGB')
        jpg.unlink()
        return t, im

    with ThreadPoolExecutor(3) as pool:
        frames = [f for f in pool.map(frame, enumerate(times)) if f is not None]
    for i in range(0,len(frames),6):
        group = frames[i:i+6]
        w,h=group[0][1].size
        sheet=Image.new('RGB',(2*w,3*(h+25)), '#181818')
        pen=ImageDraw.Draw(sheet)
        for j,(t,img) in enumerate(group):
            x=j%2*w; y=j//2*(h+25)
            pen.text((x+4,y+4),f'{t:.3f} s',fill='white')
            sheet.paste(img,(x,y+25))
        sheet.save(folder/f'sheet-{i//6:02}.jpg',quality=88)
    # Share the exact acoustic evidence between workflows. media_parts runs locally.
    with TemporaryDirectory() as work:
        _, facts = media_parts(row, Path(work))
        save(folder / 'acoustics.json', facts)
    receipt_dir=root.parent/'position-receipts'/row['id']
    LOCATOR['run'](Path(row['video']),folder/'draft.json',receipt_dir,12)
    votes=json.loads((receipt_dir/'positions.json').read_bytes())
    save(folder/'hand.json',[{'time':r['time'],'frets':r['range'],'confidence':r['confidence']} for r in votes])
    costs=json.loads((receipt_dir/'run.json').read_bytes())
    costs['preparationAndVotesSeconds']=monotonic()-started
    costs['packetHashes']={f.name:sha256(f.read_bytes()).hexdigest() for f in sorted(folder.iterdir()) if f.is_file()}
    save(receipt_dir/'packet-receipt.json',costs)


if __name__ == '__main__':
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('manifest', type=Path)
    p.add_argument('output', type=Path)
    args=p.parse_args()
    with ThreadPoolExecutor(2) as pool:
        list(pool.map(lambda row:prepare(row,args.output),json.loads(args.manifest.read_bytes())))
