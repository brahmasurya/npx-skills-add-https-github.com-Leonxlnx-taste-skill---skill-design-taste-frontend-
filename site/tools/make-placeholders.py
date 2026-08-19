#!/usr/bin/env python3
"""
Generate placeholder media so the site runs before the real footage lands.

Writes a dark, drifting dot-matrix loop per entry in works.js (plus the hero
reel) into vid/, and a first-frame WebP into assets/posters/. Replace both with
real exports via compress.sh — nothing here is meant to ship.

    python3 tools/make-placeholders.py
"""
import json, math, os, re, subprocess, sys
from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FPS, DUR = 24, 4
SIZES = {"16:9": (1280, 720), "9:16": (720, 1280), "1:1": (900, 900), "4:5": (896, 1120)}

try:
    import imageio_ffmpeg
    FFMPEG = imageio_ffmpeg.get_ffmpeg_exe()
except ImportError:
    FFMPEG = "ffmpeg"


def works():
    """Pull the WORKS array out of works.js without a JS runtime."""
    src = open(os.path.join(ROOT, "works.js")).read()
    out = []
    for block in re.findall(r"\{[^{}]*?id:\s*\"[^\"]+\"[^{}]*?\}", src, re.S):
        item = {}
        for k in ("id", "title", "src", "poster", "ratio", "category"):
            m = re.search(k + r':\s*"([^"]*)"', block)
            if m:
                item[k] = m.group(1)
        if "src" in item:
            out.append(item)
    return out


def font(px):
    for p in ("/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf",
              "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"):
        if os.path.exists(p):
            return ImageFont.truetype(p, px)
    return ImageFont.load_default()


def frame(w, h, t, label):
    """One frame: black ground, drifting radial glow, dot grid, small label."""
    img = Image.new("RGB", (w, h), (5, 5, 6))
    d = ImageDraw.Draw(img)
    cx = w * (0.5 + 0.18 * math.sin(t * 2 * math.pi))
    cy = h * (0.45 + 0.12 * math.cos(t * 2 * math.pi))
    r = max(w, h) * 0.55
    for i in range(26, 0, -1):
        k = i / 26.0
        v = int(46 * (1 - k) ** 2)
        d.ellipse([cx - r * k, cy - r * k, cx + r * k, cy + r * k], fill=(v, v, v + 2))

    step = max(10, w // 42)
    for y in range(0, h, step):
        for x in range(0, w, step):
            phase = math.sin((x / w + y / h) * 6 + t * 2 * math.pi)
            v = int(28 + 30 * (phase * 0.5 + 0.5))
            d.ellipse([x, y, x + 2, y + 2], fill=(v, v, v))

    f = font(max(13, w // 46))
    d.text((w * 0.06, h - w * 0.06), label, font=f, fill=(150, 150, 150))
    d.text((w * 0.06, h - w * 0.06 - w // 32), "PLACEHOLDER", font=f, fill=(90, 90, 90))
    return img


def encode(path, poster_path, ratio, label):
    w, h = SIZES.get(ratio, SIZES["16:9"])
    os.makedirs(os.path.dirname(path), exist_ok=True)
    os.makedirs(os.path.dirname(poster_path), exist_ok=True)
    cmd = [FFMPEG, "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgb24",
           "-s", "%dx%d" % (w, h), "-r", str(FPS), "-i", "-",
           "-c:v", "libx264", "-preset", "veryfast", "-crf", "30",
           "-pix_fmt", "yuv420p", "-movflags", "+faststart", path]
    proc = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    total = FPS * DUR
    for i in range(total):
        img = frame(w, h, i / total, label)
        if i == 0:
            img.save(poster_path, "WEBP", quality=80, method=4)
        proc.stdin.write(img.tobytes())
    proc.stdin.close()
    if proc.wait() != 0:
        sys.exit("ffmpeg failed on " + path)
    print("  %-34s %5d KB" % (os.path.relpath(path, ROOT), os.path.getsize(path) // 1024))


def logo():
    """Dark dot-matrix monogram — it sits inside the white circle in the header."""
    s = 256
    img = Image.new("RGBA", (s, s), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    f = font(150)
    d.text((s / 2, s / 2), "B", font=f, fill=(17, 17, 17, 255), anchor="mm")
    for y in range(0, s, 6):
        d.line([(0, y), (s, y)], fill=(255, 255, 255, 0), width=2)
    out = os.path.join(ROOT, "assets", "logo.webp")
    img.save(out, "WEBP", quality=90, method=4)
    print("  %-34s %5d KB" % ("assets/logo.webp", os.path.getsize(out) // 1024))


if __name__ == "__main__":
    print("hero reel")
    encode(os.path.join(ROOT, "vid", "reel.mp4"),
           os.path.join(ROOT, "assets", "posters", "reel.webp"), "16:9", "reel")
    print("work tiles")
    for w in works():
        encode(os.path.join(ROOT, w["src"]),
               os.path.join(ROOT, w.get("poster", "assets/posters/%s.webp" % w["id"])),
               w.get("ratio", "16:9"), w["id"])
    print("logo")
    logo()
