Bloodshot camel study (work in progress, not used by the site).
Copy camel.blood to src/examples/studies/ in a Bloodshot checkout, then:
  BLOOD_CC=clang-19 ./scripts/bloodshot build camel
  BLOODSHOT_TRACE=cpu BLOODSHOT_SPP=8 ./target/camel --stills out --at f0,f2,f5 --size 960x540
Frames 0-6 are colour views (side, front, front-3/4, rear-3/4, rear, head side, head front); add 10 for grey clay.
