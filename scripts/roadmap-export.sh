#!/usr/bin/env bash
# Выгрузка календаря дорожной карты на рабочий стол.
# Запуск из любого места: ~/Desktop/event-app/scripts/roadmap-export.sh
set -euo pipefail

cd "$(dirname "$0")/.."
node scripts/roadmap.mjs sync

STAMP=$(date +%Y-%m-%d)
OUT="$HOME/Desktop/zovi-roadmap-$STAMP"
ZIP="$HOME/Desktop/zovi-roadmap-$STAMP.zip"

mkdir -p "$OUT"
cp docs/roadmap/CALENDAR.md \
   docs/roadmap/ROADMAP.md \
   docs/roadmap/calendar.csv \
   docs/roadmap/roadmap.csv \
   docs/roadmap/roadmap.ics \
   "$OUT/"

{
  cat docs/roadmap/ROADMAP.md
  printf '\n---\n\n'
  cat docs/roadmap/CALENDAR.md
} > "$OUT/ОТЧЕТ-$STAMP.md"

rm -f "$ZIP"
if command -v zip >/dev/null 2>&1; then
  (cd "$HOME/Desktop" && zip -q -r "$(basename "$ZIP")" "$(basename "$OUT")")
else
  ditto -c -k --sequesterRsrc "$OUT" "$ZIP"
fi

echo ""
echo "Папка:  $OUT"
echo "Архив:  $ZIP"
echo ""
ls -lh "$OUT"

if command -v open >/dev/null 2>&1; then
  open "$OUT"
fi
