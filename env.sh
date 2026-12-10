# Puts the local tools first on PATH: source ./env.sh
t="$(cd "$(dirname "${BASH_SOURCE[0]:-$0}")" && pwd)/tools"
export PATH="$t/ffmpeg/bin:$t/venv/bin:$t/hyperframes/node_modules/.bin:$PATH"
export XDG_CACHE_HOME="$t/cache"
