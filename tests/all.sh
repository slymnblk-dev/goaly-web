#!/bin/sh
# Every test. Stops at the first failure.
set -e
cd "$(dirname "$0")/.."
mkdir -p tests/shots
python3 build.py > /dev/null
node tests/rules.test.js
for t in run quiet_phone swipe_title layout add_leaves solo focus_line order still minutes feel profile move qa standalone; do python3 tests/$t.py; done
echo ALL PASSED
