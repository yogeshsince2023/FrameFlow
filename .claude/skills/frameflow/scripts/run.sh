#!/bin/sh
set -eu
cache=${FRAMEFLOW_HOME:-"$HOME/.frameflow"}
if ! command -v npm >/dev/null || ! node -e 'process.exit(Number(process.versions.node.split(".")[0])>=22?0:1)' 2>/dev/null; then
  case "$(uname -s)-$(uname -m)" in
    Darwin-arm64) target=darwin-arm64; sum=a729e07b7a04780eaf657544ab0a6d6c25a64a06f835cbc4caf50d9fe4126e14 ;;
    Darwin-x86_64) target=darwin-x64; sum=584e8ea7a28ae61bd74d550c23883026b6febf7c0def35588a0ff62128875272 ;;
    Linux-x86_64) target=linux-x64; sum=dde10a3a9dc4b3a942ecd0aef322dd9ed3ad869eebe7988cfba8101efd6ea937 ;;
    Linux-aarch64) target=linux-arm64; sum=b6f6681e3560e4d61ffbcd6686e25640624276f4b6b28015647bbeee0fb9a5a8 ;;
    *) echo "Unsupported platform for Node bootstrap" >&2; exit 1 ;;
  esac
  name=node-v24.24.0-$target
  if [ ! -x "$cache/$name/bin/node" ]; then
    mkdir -p "$cache"
    archive=$(mktemp "$cache/download.XXXXXX")
    trap 'rm -f "$archive"' EXIT
    curl -fsSL "https://nodejs.org/dist/v24.24.0/$name.tar.gz" -o "$archive"
    if command -v sha256sum >/dev/null; then actual=$(sha256sum "$archive"); else actual=$(shasum -a 256 "$archive"); fi
    [ "${actual%% *}" = "$sum" ] || { echo "Invalid Node checksum" >&2; exit 1; }
    tar -xzf "$archive" -C "$cache"
    rm -f "$archive"
  fi
  export PATH="$cache/$name/bin:$PATH"
fi
exec node "$(dirname "$0")/frameflow.mjs" "$@"
