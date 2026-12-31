#!/data/data/com.termux/files/usr/bin/bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

if ! command -v node >/dev/null 2>&1 || ! command -v npm >/dev/null 2>&1; then
  echo "Node.js and npm are required. In Termux run: pkg install nodejs-lts"
  exit 1
fi

if [ ! -d node_modules ]; then
  echo "Installing GANTRY dependencies..."
  npm ci
fi

echo "Building GANTRY Personal AI and GANTRY AI World..."
npm run build

export HOST="127.0.0.1"
export PORT="${PORT:-3000}"
export NODE_ENV="production"
export TRUST_PROXY="1"
export DATA_DIR="${DATA_DIR:-$HOME/.gantryvane/data}"

mkdir -p "$DATA_DIR"

echo
echo "GANTRY phone server is starting."
echo "Personal AI and AI World will share this server."
echo "Local address: http://127.0.0.1:$PORT"
echo "Persistent phone data folder: $DATA_DIR"
if [ -z "${DATABASE_URL:-}" ]; then
  echo "Storage: local SQLite on this phone. Back up this folder regularly."
else
  echo "Storage: configured PostgreSQL database."
fi
echo "Keep Termux open while people are testing. Press Ctrl+C to stop."
echo

exec npm start
