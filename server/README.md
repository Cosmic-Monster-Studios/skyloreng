# Skylore dedicated server

Minecraft 1.21.1 · NeoForge (version in `skylore-pack.properties`) · Java 21

## First start

1. Install **Java 21** (64-bit) on the server, for example Eclipse Temurin 21.
2. Unzip this pack into an empty folder.
3. Run `./start.sh` on Linux/macOS or `start.bat` on Windows.
   The first run calls `java Install.java`, which:
   - downloads the NeoForge installer from maven.neoforged.net and installs the server,
   - downloads the CurseForge mods listed in `skylore-mods.tsv` into `mods/` (SHA-1 checked).
   It needs internet access to maven.neoforged.net, Mojang's download servers (the NeoForge
   installer fetches the vanilla server and libraries), edge.forgecdn.net and www.curseforge.com.
   If a download fails, fix the network issue and run `java Install.java` again; finished
   downloads are kept.
4. The script stops and asks you to accept the Minecraft EULA. Read https://aka.ms/MinecraftEULA,
   set `eula=true` in `eula.txt`, and run the start script again.
5. Connect with the Skylore client pack of the **same version** from CurseForge.

## Settings

- Memory: edit `user_jvm_args.txt` (`-Xms`/`-Xmx`, default 8 GB).
- Server settings: `server.properties`. `allow-flight=true` matters: airships, jetpacks and
  gliders get players kicked without it.
- Use a different Java: `JAVA=/path/to/java ./start.sh`, or `set JAVA=C:\path\to\java.exe` on Windows.
- World settings live in `defaultconfigs/`; NeoForge copies them into each new world's `serverconfig/`.
  Change them before the first start, or edit `world/serverconfig/` afterwards.

## Updating to a new pack version

1. Stop the server and back up `world/`.
2. Delete the `mods/` folder, so old versions of updated mods don't stay behind
   (re-add any extra server-only mods you put there yourself).
3. Unzip the new pack over the folder. Keep `world/` and `eula.txt`; if you changed
   `server.properties`, keep your copy instead of the one in the zip.
4. Run the start script. It re-runs the installer because `skylore-mods.tsv` is newer, and
   downloads the mods again.

## What is not on the server

Client-only mods (Sodium, Iris, tooltip and HUD mods, shaders, and so on) are left out on purpose;
the list and reasons are in the pack repo at `server/client-only.json`. Players keep them.
