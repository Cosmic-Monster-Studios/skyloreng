#!/usr/bin/env bash
# Start the Skylore server. First run installs NeoForge and downloads the mods (java Install.java).
set -euo pipefail
cd "$(dirname "$0")"

JAVA="${JAVA:-java}"
NEO="$(sed -n 's/^neoforge.version=//p' skylore-pack.properties)"
ARGS="libraries/net/neoforged/neoforge/${NEO}/unix_args.txt"

if ! "$JAVA" -version 2>&1 | grep -qE 'version "(2[1-9]|[3-9][0-9])'; then
  echo "Skylore needs Java 21 or newer. Set JAVA=/path/to/java21/bin/java or put Java 21 on PATH." >&2
  exit 1
fi

if [ ! -f "$ARGS" ] || [ ! -f .skylore-installed ] || [ skylore-mods.tsv -nt .skylore-installed ]; then
  "$JAVA" Install.java
  touch .skylore-installed
fi

if ! grep -qs '^eula=true' eula.txt; then
  echo "Read https://aka.ms/MinecraftEULA, then set eula=true in eula.txt and run this again." >&2
  [ -f eula.txt ] || printf '#By changing the setting below to TRUE you are indicating your agreement to our EULA (https://aka.ms/MinecraftEULA).\neula=false\n' > eula.txt
  exit 1
fi

exec "$JAVA" @user_jvm_args.txt @"$ARGS" nogui "$@"
