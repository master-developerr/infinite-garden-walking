#!/bin/bash
# rebuild the clay model, re-render silhouettes and compare with the reference photo
cd "$(dirname "$0")"
/tmp/bpyenv/bin/python camel_loft.py build 2>&1 | grep -E "Traceback|Error|verts"
/tmp/bpyenv/bin/python camel_sil.py _clay/loft.blend /home/user/work/shots/sil 2>&1 | grep -c wrote
python3 camel_compare.py /home/user/work/refs/merz_mask.png /home/user/work/shots/sil/sil_side.png _clay/landmarks.json /home/user/work/shots/cmp
