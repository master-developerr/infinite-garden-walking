#!/bin/bash
# usage: gc.sh 'plan'  (waits for result)
rm -f /tmp/g.out; echo "$1" > /tmp/g.cmd; for i in $(seq 1 1150); do [ -f /tmp/g.out ] && grep -q DONE /tmp/g.out && break; sleep 0.5; done; cat /tmp/g.out
