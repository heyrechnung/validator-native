#!/usr/bin/env bash
# Compares heyrechnung with the KoSIT validator on the official XRechnung test suite.
# Usage: ./run.sh [heyrechnung version]
set -euo pipefail
cd "$(dirname "$0")"

version=${1:-$(npm view @heyrechnung/validator version)}
version=${version#v}

kosit=https://github.com/itplr-kosit
cli=https://github.com/heyrechnung/validator-native/releases/download/v$version

case "$(uname -s)-$(uname -m)" in
  Linux-x86_64) archive=hey-validate-linux-x64.tar.gz ;;
  Linux-aarch64) archive=hey-validate-linux-arm64.tar.gz ;;
  Darwin-arm64) archive=hey-validate-macos-arm64.tar.gz ;;
  *) echo "No hey-validate build for this platform" >&2; exit 1 ;;
esac

rm -rf work
mkdir -p work/cli

download() {
  curl -fsSL --retry 3 -o "work/$2" "$1"
}
verify() {
  echo "$1  work/$2" | shasum -a 256 -c - >&2
}

download "$kosit/validator/releases/download/v1.6.3/validator-1.6.3-standalone.jar" kosit.jar
verify 799e64befca97d4080e03608c80b85dd5a5ecc5f4ae4f35d1116ec2855b9a7c9 kosit.jar

download "$kosit/validator-configuration-xrechnung/releases/download/v2026-08-31/xrechnung-3.0.2-validator-configuration-2026-08-31.zip" configuration.zip
verify 2530cd107c414511c5d0462ec10f886910395abfca820db82e83d70bf01221a8 configuration.zip
unzip -q work/configuration.zip -d work/configuration

download "$kosit/xrechnung-testsuite/releases/download/v2026-08-31/xrechnung-3.0.2-testsuite-2026-08-31.zip" testsuite.zip
verify 1e81ef7563e0fa04c0e0b0631318a7e0843a3c0beb57d83ef95ac0c4a095e3d7 testsuite.zip
unzip -q work/testsuite.zip -d work/testsuite

download "$cli/$archive" "$archive"
download "$cli/SHA256SUMS" SHA256SUMS
verify "$(awk -v file="$archive" '$2 == file { print $1 }' work/SHA256SUMS)" "$archive"
tar -xzf "work/$archive" -C work/cli

npm install --silent --no-save --no-package-lock --no-audit --no-fund "@heyrechnung/validator@$version"

node benchmark.mjs "$version"
