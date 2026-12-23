#!/bin/bash
# 예정의 숲 배포 준비: 버전 번호 새로 붙이고 고정 규칙 검사 (바람의 대륙 파일은 건드리지 않음)
set -e; cd "$(dirname "$0")/.."; bash .lock/hash.sh; V=$(date +%s); O=$(grep -o 'window.FV="[0-9]*"' forest/index.html | grep -o '[0-9]*'); if [ "$V" -le "$O" ]; then V=$((O+1)); fi
sed -i "s/$O/$V/g" forest/index.html; for f in forest/*.js; do node --check "$f"; done; node .lock/lock-check.js; echo "버전 $V"
