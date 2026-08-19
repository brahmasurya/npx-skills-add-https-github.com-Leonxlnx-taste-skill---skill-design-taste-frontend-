#!/usr/bin/env bash
# ---------------------------------------------------------------------------
# compress.sh — batch-encode source footage for this site.
#
#   ./compress.sh <source-dir> [tile|hero]
#
# Encodes every video in <source-dir> to H.264 MP4 in vid/ and extracts a
# poster frame to assets/posters/ as WebP. Tile mode caps width at 1280;
# hero mode keeps the source width for the full-bleed reel.
#
# Requires ffmpeg (with libx264 and libwebp). Output names match the source
# basename, which is what works.js `src` / `poster` should point at.
# ---------------------------------------------------------------------------
set -euo pipefail

SRC_DIR="${1:-source}"
MODE="${2:-tile}"
HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
OUT_VID="$HERE/vid"
OUT_POSTER="$HERE/assets/posters"
POSTER_AT="00:00:01"          # timestamp the poster frame is grabbed from

command -v ffmpeg >/dev/null || { echo "ffmpeg not found on PATH"; exit 1; }
[ -d "$SRC_DIR" ] || { echo "no such directory: $SRC_DIR"; exit 1; }

mkdir -p "$OUT_VID" "$OUT_POSTER"

# tiles are capped at 1280 wide; the hero reel keeps its native width.
if [ "$MODE" = "hero" ]; then
  SCALE="scale=trunc(iw/2)*2:trunc(ih/2)*2"
else
  SCALE="scale='min(1280,iw)':-2"
fi

shopt -s nullglob nocaseglob
files=("$SRC_DIR"/*.{mp4,mov,m4v,webm,avi,mkv})
[ ${#files[@]} -gt 0 ] || { echo "no video files in $SRC_DIR"; exit 1; }

for f in "${files[@]}"; do
  name="$(basename "${f%.*}")"
  echo "→ $name"

  ffmpeg -y -loglevel error -i "$f" \
    -vf "$SCALE" \
    -c:v libx264 -crf 24 -preset slow -pix_fmt yuv420p \
    -profile:v high -level 4.0 \
    -c:a aac -b:a 128k -ac 2 \
    -movflags +faststart \
    "$OUT_VID/$name.mp4"

  # poster: one frame, same scale rules, WebP
  ffmpeg -y -loglevel error -ss "$POSTER_AT" -i "$f" \
    -frames:v 1 -vf "$SCALE" \
    -c:v libwebp -quality 80 -compression_level 6 \
    "$OUT_POSTER/$name.webp" \
  || ffmpeg -y -loglevel error -i "$f" \
       -frames:v 1 -vf "$SCALE" \
       -c:v libwebp -quality 80 -compression_level 6 \
       "$OUT_POSTER/$name.webp"

  printf "   %s  %s KB video / %s KB poster\n" "$name" \
    "$(( $(stat -c%s "$OUT_VID/$name.mp4") / 1024 ))" \
    "$(( $(stat -c%s "$OUT_POSTER/$name.webp") / 1024 ))"
done

echo
echo "Done. Point works.js at vid/<name>.mp4 and assets/posters/<name>.webp."
