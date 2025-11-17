#!/usr/bin/env bash
set -euo pipefail

APP_USER=${APP_USER:-ubuntu}
REPO_URL="https://github.com/SuryanshhRajput/AI-CONTRACT-FORGE-AUDITOR"
CLONE_DIR="/home/${APP_USER}/AI-CONTRACT-FORGE-AUDITOR"
SERVER_DIR="/home/${APP_USER}/ai-contract-forge-server"

sudo apt-get update
sudo apt-get install -y curl git build-essential

if ! command -v node >/dev/null 2>&1 || [[ "$(node -v)" != v18* ]]; then
  curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
  sudo apt-get install -y nodejs
fi

sudo npm install -g pm2

if [[ -d "${CLONE_DIR}/.git" ]]; then
  git -C "${CLONE_DIR}" pull --rebase
else
  git clone "${REPO_URL}" "${CLONE_DIR}"
fi

mkdir -p "${SERVER_DIR}"
rsync -a --delete "${CLONE_DIR}/server/express-api/" "${SERVER_DIR}/"

cd "${SERVER_DIR}"
npm install

if pm2 describe ai-forge-api >/dev/null 2>&1; then
  pm2 restart ai-forge-api
else
  pm2 start index.js --name ai-forge-api
fi

pm2 save
pm2 startup -y

