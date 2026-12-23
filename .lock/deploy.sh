#!/bin/bash
# 배포: 검사(문법 + 고정 규칙)를 통과해야만 커밋·푸시. 사용: bash .lock/deploy.sh "설명"
set -euo pipefail; cd "$(dirname "$0")/.."; [ -n "${1:-}" ] || { echo "설명 필요"; exit 1; }
bash .lock/bump.sh > /tmp/bump.log 2>&1 || { cat /tmp/bump.log; echo "배포 안 함"; exit 1; }
tail -1 /tmp/bump.log; git add -A forest .lock; git commit -qm "$1"; git push -q origin HEAD; git log --oneline -1
