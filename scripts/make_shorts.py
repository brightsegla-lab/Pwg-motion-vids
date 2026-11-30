"""Vertical 9:16 Shorts (1080×1920) cut from an episode's final 16:9 render.

Each Short stacks crops of the 16:9 frame ("panels": the brand, the scene header, the
3D visual, the card, the Nora/Ben orbs) as tiles on a cream background, so the text stays
readable on a phone. Panels are listed top to bottom in episodes/<slug>/shorts.json:

  {"source": "release/<slug>-final-1080p.mp4",
   "shorts": [{"id": "1-blubberflasche", "start": 215.30, "end": 235.32,
               "panels": [{"crop": [x, y, w, h], "width": 1000}, ...]}]}

`width` is the panel's target width on the 1080-wide canvas (≤ 1032); heights follow the
crop's aspect ratio. If the stack is taller than the canvas, every panel is scaled down by
the same factor. Output: episodes/<slug>/renders/shorts/<id>.mp4 (H.264 + AAC, faststart).

Usage: python3 scripts/make_shorts.py episodes/<slug> [id ...]
"""
import json, pathlib, subprocess, sys

ep = pathlib.Path(sys.argv[1])
only = set(sys.argv[2:])
spec = json.load(open(ep / "shorts.json"))
src = ep / spec["source"]
out_dir = ep / "renders" / "shorts"
out_dir.mkdir(parents=True, exist_ok=True)

CW, CH = 1080, 1920
MARGIN, GAP = 48, 22
BG = spec.get("background", "0xE9E3D6")

def build(seg, out, fade_in, fade_out):
    """One segment → mp4: its panels stacked on the 1080×1920 canvas."""
    panels = seg["panels"]
    sizes = [(p["width"], p["width"] * p["crop"][3] / p["crop"][2]) for p in panels]
    total = sum(h for _, h in sizes) + GAP * (len(sizes) - 1)
    k = min(1.0, (CH - 2 * MARGIN) / total)
    sizes = [(round(w * k / 2) * 2, round(h * k / 2) * 2) for w, h in sizes]
    total = sum(h for _, h in sizes) + GAP * (len(sizes) - 1)
    y = (CH - total) // 2
    dur = seg["end"] - seg["start"]
    parts = [f"color=c={BG}:s={CW}x{CH}:r=30:d={dur:.3f}[bg]", f"[0:v]split={len(panels)}" + "".join(f"[s{i}]" for i in range(len(panels)))]
    last = "bg"
    for i, (p, (w, h)) in enumerate(zip(panels, sizes)):
        x0, y0, cw, ch = p["crop"]
        parts.append(f"[s{i}]crop={cw}:{ch}:{x0}:{y0},scale={w}:{h}:flags=lanczos[p{i}]")
        parts.append(f"[{last}][p{i}]overlay=x={(CW - w) // 2}:y={y}:shortest=1[o{i}]")
        last = f"o{i}"
        y += h + GAP
    vf, af = [], []
    if fade_in:
        vf.append(f"fade=t=in:st=0:d=0.25:color={BG}")
        af.append("afade=t=in:st=0:d=0.15")
    else:
        af.append("afade=t=in:st=0:d=0.04")  # no click at a jump cut
    if fade_out:
        vf.append(f"fade=t=out:st={max(0, dur - 0.35):.3f}:d=0.35:color={BG}")
        af.append(f"afade=t=out:st={max(0, dur - 0.35):.3f}:d=0.35")
    else:
        af.append(f"afade=t=out:st={max(0, dur - 0.04):.3f}:d=0.04")
    parts.append(f"[{last}]" + ",".join(vf + ["format=yuv420p"]) + "[v]")
    parts.append("[0:a]" + ",".join(af) + "[a]")
    cmd = ["ffmpeg", "-v", "error", "-y", "-ss", f"{seg['start']:.3f}", "-to", f"{seg['end']:.3f}", "-i", str(src),
           "-filter_complex", ";".join(parts), "-map", "[v]", "-map", "[a]",
           "-c:v", "libx264", "-preset", "slow", "-crf", "19", "-r", "30", "-c:a", "aac", "-b:a", "160k", "-ar", "48000", str(out)]
    subprocess.run(cmd, check=True)
    return k


for s in spec["shorts"]:
    if only and s["id"] not in only:
        continue
    # a Short is either one range with one stack of panels, or "segments": consecutive or jump-cut
    # ranges, each with its own stack (the layout changes from the game card to the explanation)
    segs = s.get("segments") or [{"start": s["start"], "end": s["end"], "panels": s["panels"]}]
    out = out_dir / f"{s['id']}.mp4"
    tmp = [out_dir / f".{s['id']}-{i}.mp4" for i in range(len(segs))]
    ks = [build(g, t, i == 0, i == len(segs) - 1) for i, (g, t) in enumerate(zip(segs, tmp))]
    if len(segs) == 1:
        tmp[0].rename(out)
    else:
        lst = out_dir / f".{s['id']}.txt"
        lst.write_text("".join(f"file '{t.name}'\n" for t in tmp))
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", str(lst), "-c", "copy", "-movflags", "+faststart", str(out)], check=True)
        lst.unlink()
        for t in tmp:
            t.unlink()
    dur = sum(g["end"] - g["start"] for g in segs)
    print(out, f"{dur:.1f}s", "scale " + "/".join(f"{k:.2f}" for k in ks), f"{out.stat().st_size / 1e6:.1f} MB")
