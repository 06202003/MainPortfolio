#!/usr/bin/env bash
# Build & compress Google Flow raw MP4 clips for web background playback.
# Usage:
#   bash scripts/build-bg-videos.sh
#   bash scripts/build-bg-videos.sh --pingpong hero

set -euo pipefail

RAW_DIR="media/bg/raw"
OUT_DIR="media/bg"
PINGPONG_TARGET=""

if [[ "${1:-}" == "--pingpong" && -n "${2:-}" ]]; then
  PINGPONG_TARGET="$2"
fi

if ! command -v ffmpeg >/dev/null 2>&1; then
  echo "ERROR: ffmpeg is not installed or not in PATH."
  exit 1
fi

mkdir -p "$RAW_DIR" "$OUT_DIR"

CLIPS=(hero sparc-costly sparc-cache sparc-efficient publications projects profile contact dim)
TOTAL_DESKTOP_BYTES=0

for name in "${CLIPS[@]}"; do
  src="$RAW_DIR/${name}.mp4"
  if [[ ! -f "$src" ]]; then
    echo "[SKIP] $src not found"
    continue
  fi

  echo "[BUILD] Processing $name from $src..."
  work_src="$src"
  tmp_pingpong=""

  if [[ "$PINGPONG_TARGET" == "$name" ]]; then
    tmp_pingpong="$OUT_DIR/.tmp-${name}-pingpong.mp4"
    echo "  -> Generating seamless ping-pong loop"
    ffmpeg -y -i "$src" -filter_complex "[0:v]reverse[r];[0:v][r]concat=n=2:v=1" -an "$tmp_pingpong" -loglevel error
    work_src="$tmp_pingpong"
  fi

  # 1. Desktop MP4 (1920px, 24fps, H.264 CRF 28, faststart)
  ffmpeg -y -i "$work_src" -vf "scale=1920:-2,fps=24" -c:v libx264 -crf 28 -preset slow -an -movflags +faststart "$OUT_DIR/${name}.mp4" -loglevel error

  # 2. Desktop WebM (1920px, 24fps, VP9 CRF 36)
  ffmpeg -y -i "$work_src" -vf "scale=1920:-2,fps=24" -c:v libvpx-vp9 -crf 36 -b:v 0 -an "$OUT_DIR/${name}.webm" -loglevel error

  # 3. Mobile MP4 (960px, 24fps, H.264 CRF 30)
  ffmpeg -y -i "$work_src" -vf "scale=960:-2,fps=24" -c:v libx264 -crf 30 -preset slow -an -movflags +faststart "$OUT_DIR/${name}-mobile.mp4" -loglevel error

  # 4. First-frame Poster WebP (quality 80)
  ffmpeg -y -i "$work_src" -vframes 1 -c:v libwebp -quality 80 "$OUT_DIR/${name}-poster.webp" -loglevel error

  [[ -n "$tmp_pingpong" && -f "$tmp_pingpong" ]] && rm -f "$tmp_pingpong"

  mp4_bytes=$(wc -c < "$OUT_DIR/${name}.mp4")
  webm_bytes=$(wc -c < "$OUT_DIR/${name}.webm")
  mob_bytes=$(wc -c < "$OUT_DIR/${name}-mobile.mp4")
  poster_bytes=$(wc -c < "$OUT_DIR/${name}-poster.webp")
  TOTAL_DESKTOP_BYTES=$((TOTAL_DESKTOP_BYTES + mp4_bytes))

  printf "  -> %-22s %6d KB | %-22s %6d KB | %-25s %6d KB | poster %4d KB\n" \
    "${name}.mp4" $((mp4_bytes / 1024)) \
    "${name}.webm" $((webm_bytes / 1024)) \
    "${name}-mobile.mp4" $((mob_bytes / 1024)) \
    $((poster_bytes / 1024))
done

TOTAL_MB=$(awk "BEGIN {printf \"%.2f\", $TOTAL_DESKTOP_BYTES / 1048576}")
echo "Total desktop MP4 payload: ${TOTAL_MB} MB"
if (( TOTAL_DESKTOP_BYTES > 12582912 )); then
  echo "WARNING: Desktop video set exceeds 12 MB budget (${TOTAL_MB} MB). Increase CRF or shorten clips."
fi
