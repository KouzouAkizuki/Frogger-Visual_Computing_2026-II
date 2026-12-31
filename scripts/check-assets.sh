#!/usr/bin/env bash
# Valida que cada recurso referenciado por el código exista con mayúsculas exactas.
set -euo pipefail

cd "$(dirname "$0")/.."

fail=0

# 1) Scripts referenciados en frogger/index.html (case-sensitive)
for f in $(grep -oP 'src="\K[^"]+' frogger/index.html | grep -v '^http'); do
  if [ ! -f "frogger/$f" ]; then
    echo "ERROR: falta frogger/$f"
    fail=1
  fi
done

# 2) Sprites declarados en SPRITE_NAMES (images/*.png)
names=$(node -e "const s=require('fs').readFileSync('frogger/sprites.js','utf8');const m=s.match(/SPRITE_NAMES = \[([\s\S]*?)\]/);console.log(m[1].match(/'[^']+'/g).map(x=>x.slice(1,-1)).join(' '))")
for name in $names; do
  if [ ! -f "images/$name.png" ]; then
    echo "ERROR: falta images/$name.png"
    fail=1
  fi
done

# 3) Música y efectos declarados en MUSIC_NAMES/SOUND_NAMES (music/*.mp3)
music=$(node -e "const s=require('fs').readFileSync('frogger/audio.js','utf8');const m=[...s.matchAll(/const (?:MUSIC_NAMES|SOUND_NAMES) = \[([^\]]*)\]/g)];console.log(m.map(x=>x[1]).join(',').match(/'[^']+'/g).map(x=>x.slice(1,-1)).join(' '))")
for name in $music; do
  if [ ! -f "music/$name.mp3" ]; then
    echo "ERROR: falta music/$name.mp3"
    fail=1
  fi
done

if [ "$fail" -eq 0 ]; then
  echo "check-assets: OK"
fi
exit $fail