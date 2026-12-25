#!/bin/sh
# Puts the address of the family's server into the app. Xcode runs this at each build. Without
# server.properties, Vault works on one phone only. See server/README.md.
set -eu

from="$SRCROOT/../server.properties"
to="$TARGET_BUILD_DIR/$UNLOCALIZED_RESOURCES_FOLDER_PATH/server.json"
rm -f "$to"
[ -f "$from" ] || exit 0

value() { sed -n "s/^[[:space:]]*$1[[:space:]]*=[[:space:]]*//p" "$from" | tail -1 | tr -d ' \r\\'; }
url=$(value url)
key=$(value key)
# A secret key would give everybody with the app all rights on the server.
if ! printf '%s' "$url" | grep -Eqx 'https://[a-z0-9.-]+' ||
  ! printf '%s' "$key" | grep -Eqx 'sb_publishable_[A-Za-z0-9_-]+'; then
  echo "error: server.properties needs an https address and a publishable key"
  exit 1
fi
printf '{"url":"%s","key":"%s"}\n' "$url" "$key" >"$to"
