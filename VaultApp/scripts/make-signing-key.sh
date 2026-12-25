#!/bin/sh
# Makes the key that proves an update of Oritra is really yours. Run it once, ever.
# The key and its password go into a folder of their own, outside the project.
set -eu
umask 077
folder="${VAULT_KEY_DIR:-$HOME/Vault signing key}"

if [ -e "$folder" ]; then
  echo "There is already something in \"$folder\". Nothing was changed." >&2
  exit 1
fi
command -v keytool >/dev/null || { echo "keytool is missing. It comes with the JDK." >&2; exit 1; }

# Made in a folder beside it first, so that a failure leaves no half a key.
new="$folder.new"
mkdir "$new"
trap 'rm -rf "$new"' EXIT
VAULT_KEY_PASSWORD=$(openssl rand -hex 24)
export VAULT_KEY_PASSWORD
keytool -genkeypair -keystore "$new/vault.keystore" -storetype PKCS12 -alias vault \
  -keyalg RSA -keysize 4096 -validity 20000 -dname "CN=Vault" \
  -storepass:env VAULT_KEY_PASSWORD 2>/dev/null
printf 'password=%s\n' "$VAULT_KEY_PASSWORD" > "$new/signing.properties"
fingerprint=$(keytool -list -v -keystore "$new/vault.keystore" -alias vault \
  -storepass:env VAULT_KEY_PASSWORD | sed -n 's/.*SHA256: //p')
mv "$new" "$folder"

echo "The key is in \"$folder\"."
echo
echo "Copy that whole folder to two other places now, such as a USB stick and a"
echo "password manager. Without it, Oritra can never be updated on any phone again."
echo "Never send it to anybody: with it, they could make a false update."
echo
echo "Its fingerprint, which is no secret: $fingerprint"
