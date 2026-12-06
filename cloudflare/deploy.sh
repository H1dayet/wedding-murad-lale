#!/usr/bin/env sh
# Deploy the invitation to huselabs.az/murad-lale. Run from anywhere: sh cloudflare/deploy.sh
set -e
cd "$(dirname "$0")"
rm -rf site && mkdir -p site/murad-lale
cp -r ../index.html ../style.css ../script.js ../assets site/murad-lale/
npx --yes wrangler@latest deploy
