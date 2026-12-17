#!/usr/bin/env bash
# Выгрузка календаря дорожной карты.
# Постоянная папка latest перезаписывается, датированные снимки копятся.
set -euo pipefail

cd "$(dirname "$0")/.."
node scripts/roadmap.mjs sync

STAMP=$(date +%Y-%m-%d)
OUT="$HOME/Desktop/zovi-roadmap-$STAMP"
LATEST="$HOME/Desktop/zovi-roadmap-latest"
ZIP="$HOME/Desktop/zovi-roadmap-$STAMP.zip"

FILES=(CALENDAR.md ROADMAP.md calendar.csv roadmap.csv roadmap.ics)

mkdir -p "$OUT"
for f in "${FILES[@]}"; do cp "docs/roadmap/$f" "$OUT/"; done
{
  cat docs/roadmap/ROADMAP.md
  printf '\n---\n\n'
  cat docs/roadmap/CALENDAR.md
} > "$OUT/ОТЧЕТ-$STAMP.md"

rm -rf "$LATEST"
mkdir -p "$LATEST"
for f in "${FILES[@]}"; do cp "docs/roadmap/$f" "$LATEST/"; done
{
  cat docs/roadmap/ROADMAP.md
  printf '\n---\n\n'
  cat docs/roadmap/CALENDAR.md
} > "$LATEST/ОТЧЕТ.md"
printf 'Собрано: %s\nОбновляется при каждом запуске roadmap-export.sh\n' "$(date '+%Y-%m-%d %H:%M')" > "$LATEST/КОГДА.txt"

rm -f "$ZIP"
if command -v zip >/dev/null 2>&1; then
  (cd "$HOME/Desktop" && zip -q -r "$(basename "$ZIP")" "$(basename "$OUT")")
else
  ditto -c -k --sequesterRsrc "$OUT" "$ZIP"
fi

echo ""
echo "Последняя версия: $LATEST"
echo "Снимок за день:   $OUT"
echo "Архив:            $ZIP"
echo ""
ls -lh "$LATEST"

if command -v open >/dev/null 2>&1; then
  open "$LATEST"
fi
