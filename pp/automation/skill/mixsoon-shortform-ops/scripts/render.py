"""render.py <plan_idx> <raw.mp4> <out.mp4>  -> overlays hook/comment + bottom-center subtitles, 1080x1920"""
import sys, json, subprocess, re, os
from PIL import Image, ImageDraw, ImageFont

W, H = 1080, 1920
BOLD = '/usr/share/fonts/truetype/google-fonts/Poppins-Bold.ttf'
SEMI = '/usr/share/fonts/opentype/inter/Inter-SemiBold.otf'
REG = '/usr/share/fonts/opentype/inter/Inter-Medium.otf'
if not os.path.exists(SEMI):
    SEMI = BOLD
if not os.path.exists(REG):
    REG = SEMI


def wrap(draw, text, font, maxw):
    words, lines, cur = text.split(), [], ''
    for w in words:
        t = (cur + ' ' + w).strip()
        if draw.textlength(t, font=font) <= maxw:
            cur = t
        else:
            lines.append(cur); cur = w
    if cur:
        lines.append(cur)
    return lines


def label_png(text, path):
    im = Image.new('RGBA', (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    f = ImageFont.truetype(BOLD, 40)
    lines = wrap(d, text.upper(), f, 560)
    lh = 52; padx, pady = 22, 12
    bw = max(d.textlength(l, font=f) for l in lines) + 2 * padx
    bh = lh * len(lines) + 2 * pady
    x0 = (W - bw) / 2; y0 = 250
    d.rectangle([x0, y0, x0 + bw, y0 + bh], fill=(225, 38, 43, 255))
    for i, l in enumerate(lines):
        tw = d.textlength(l, font=f)
        d.text(((W - tw) / 2, y0 + pady + i * lh - 4), l, font=f, fill='white')
    im.save(path)


def comment_png(name, text, path):
    im = Image.new('RGBA', (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    f1 = ImageFont.truetype(REG, 24); f2 = ImageFont.truetype(SEMI, 36)
    lines = wrap(d, text, f2, 640)
    top = f"Reply to {name}'s comment"
    bw = max([d.textlength(top, font=f1)] + [d.textlength(l, font=f2) for l in lines]) + 44
    bh = 34 + 48 * len(lines) + 26
    x0, y0 = 60, 250
    d.rounded_rectangle([x0, y0, x0 + bw, y0 + bh], radius=18, fill=(255, 255, 255, 245))
    d.text((x0 + 22, y0 + 14), top, font=f1, fill=(120, 120, 120))
    for i, l in enumerate(lines):
        d.text((x0 + 22, y0 + 46 + i * 48), l, font=f2, fill=(20, 20, 20))
    im.save(path)


def sub_png(text, path):
    im = Image.new('RGBA', (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    f = ImageFont.truetype(SEMI, 40)
    lines = wrap(d, text, f, 860)
    for i, l in enumerate(lines):
        tw = d.textlength(l, font=f)
        d.text(((W - tw) / 2, 1440 + i * 52), l, font=f, fill='white', stroke_width=3, stroke_fill=(0, 0, 0, 200))
    im.save(path)


def speech_segments(src, dur):
    r = subprocess.run(['ffmpeg', '-i', src, '-af', 'highpass=f=150,lowpass=f=4000,silencedetect=n=-34dB:d=0.28', '-f', 'null', '-'],
                       capture_output=True, text=True).stderr
    ss = [float(x) for x in re.findall(r'silence_start: ([\d.]+)', r)]
    se = [float(x) for x in re.findall(r'silence_end: ([\d.]+)', r)]
    sil = []
    for i, s in enumerate(ss):
        e = se[i] if i < len(se) else dur
        sil.append((s, e))
    segs, t = [], 0.0
    for s, e in sil:
        if s - t > 0.15:
            segs.append([t, s])
        t = e
    if dur - t > 0.15:
        segs.append([t, dur])
    return segs


def timings(segs, n, dur):
    segs = [s for s in segs if s[1] - s[0] >= 0.2]
    if not segs:
        return [[dur * i / n, dur * (i + 1) / n] for i in range(n)], 'even'
    while len(segs) > n:  # merge smallest gap
        gaps = [segs[i + 1][0] - segs[i][1] for i in range(len(segs) - 1)]
        k = gaps.index(min(gaps)); segs[k] = [segs[k][0], segs[k + 1][1]]; del segs[k + 1]
    while len(segs) < n:  # split longest
        k = max(range(len(segs)), key=lambda i: segs[i][1] - segs[i][0])
        a, b = segs[k]; m = (a + b) / 2; segs[k:k + 1] = [[a, m], [m, b]]
    out = []
    for i, (a, b) in enumerate(segs):
        nxt = segs[i + 1][0] if i + 1 < len(segs) else dur
        out.append([max(0, a - 0.05), min(nxt, b + 0.35) if i + 1 < len(segs) else dur])
    return out, 'speech'


def main():
    idx, src, out = int(sys.argv[1]), sys.argv[2], sys.argv[3]
    it = json.load(open('/home/claude/tts/plan.json'))[idx]
    tmp = f'/tmp/ov{idx}'; os.makedirs(tmp, exist_ok=True)
    dur = float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', src], capture_output=True, text=True).stdout)
    if it.get('comment'):
        comment_png(it['commenter'], it['comment'], f'{tmp}/top.png')
    else:
        label_png(it['hook'], f'{tmp}/top.png')
    tms, mode = timings(speech_segments(src, dur), len(it['lines']), dur)
    inputs = ['-i', src, '-loop', '1', '-i', f'{tmp}/top.png']
    for i, l in enumerate(it['lines']):
        sub_png(l, f'{tmp}/s{i}.png'); inputs += ['-loop', '1', '-i', f'{tmp}/s{i}.png']
    fc = '[0:v]scale=1080:1920:flags=lanczos,setsar=1[b];[b][1:v]overlay=0:0:shortest=1[v0]'
    for i, (a, b) in enumerate(tms):
        fc += f";[v{i}][{i + 2}:v]overlay=0:0:shortest=1:enable='between(t,{a:.2f},{b:.2f})'[v{i + 1}]"
    last = f'v{len(tms)}'
    cmd = ['ffmpeg', '-v', 'error', '-y', *inputs, '-filter_complex', fc, '-map', f'[{last}]', '-map', '0:a?', '-t', f'{dur:.3f}',
           '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '20', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '128k', '-movflags', '+faststart', out]
    subprocess.run(cmd, check=True)
    print(json.dumps({'idx': idx, 'mode': mode, 'tms': [[round(a, 2), round(b, 2)] for a, b in tms]}))


main()
