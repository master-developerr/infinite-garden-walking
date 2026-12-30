# The astronaut from beginning to end, about six minutes: sculpt, hang the cloth, unfold, paint, pack
set -e; python tools/man.py | cut -c1-70 & python tools/drape.py .0050 460 | tail -3; wait; python tools/skin.py 4096 | tail -2; python tools/paint.py | tail -1; python tools/pack15.py
