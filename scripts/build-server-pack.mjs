#!/usr/bin/env node
/**
 * Build a dedicated-server pack: dist/Skylore-Server-<manifest version>.zip
 *
 * The zip holds the server templates from server/ (start scripts, installer, JVM args,
 * server.properties, README), the server-relevant overrides (config, defaultconfigs, kubejs,
 * patchouli_books), the first-party jars, and every CurseForge mod in manifest.json except the
 * client-only ones in server/client-only.json. CurseForge jars are copied from SKYLORE_SERVER_JARS
 * (default: the Dev instance's mods/) after a SHA-1 check, so the server needs no CurseForge app.
 * skylore-mods.tsv lists them too: on the server, `java Install.java` (run by start.sh / start.bat)
 * installs NeoForge and re-downloads any listed mod that is missing.
 *
 * Usage:
 *   node scripts/build-server-pack.mjs
 *   SKYLORE_LOCAL_MODS=/path/to/jars node scripts/build-server-pack.mjs
 *   SKYLORE_SERVER_JARS=/path/to/jars node scripts/build-server-pack.mjs
 *
 * server/mods.lock.json (file names, SHA-1s, download URLs) is refreshed from the Dev instance's
 * minecraftinstance.json when SKYLORE_DEV_INSTANCE (default: the local Dev path) has one; otherwise
 * the committed lock is used. Test-only jars (Marionette) are never packed.
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.resolve(__dirname, '..');
const SERVER = path.join(REPO, 'server');
const LOCK = path.join(SERVER, 'mods.lock.json');
const LOCAL_MODS = process.env.SKYLORE_LOCAL_MODS || path.join(REPO, 'local-mods');
const DEV_INSTANCE = process.env.SKYLORE_DEV_INSTANCE || '/mnt/storage/CF/Instances/Skylore Dev 1.21';
// CurseForge jars to bundle into mods/; defaults to the Dev instance's mods/ when it exists.
const SERVER_JARS = process.env.SKYLORE_SERVER_JARS || path.join(DEV_INSTANCE, 'mods');
const EXCLUDE_JAR_SUBSTR = ['marionette'];
// overrides/ folders the server needs; shaderpacks, minemenu and resourcepacks are client-only.
const SERVER_OVERRIDES = ['config', 'defaultconfigs', 'kubejs', 'patchouli_books'];
// Template files copied verbatim to the pack root.
const TEMPLATES = ['README.md', 'Install.java', 'start.sh', 'start.bat', 'user_jvm_args.txt', 'server.properties'];

const manifest = JSON.parse(fs.readFileSync(path.join(REPO, 'manifest.json'), 'utf8'));
const loader = manifest.minecraft.modLoaders.find((l) => l.primary) || manifest.minecraft.modLoaders[0];
const neoVersion = loader.id.replace(/^neoforge-/, '');
const clientOnly = new Map(
  JSON.parse(fs.readFileSync(path.join(SERVER, 'client-only.json'), 'utf8')).clientOnly.map((m) => [m.projectID, m]),
);

// --- lock: projectID -> { fileID, fileName, sha1, url } ---------------------------------
const lock = fs.existsSync(LOCK) ? JSON.parse(fs.readFileSync(LOCK, 'utf8')) : {};
const instanceJson = path.join(DEV_INSTANCE, 'minecraftinstance.json');
if (fs.existsSync(instanceJson)) {
  const addons = JSON.parse(fs.readFileSync(instanceJson, 'utf8')).installedAddons || [];
  const byProject = new Map(addons.map((a) => [a.addonID, a.installedFile]));
  for (const f of manifest.files) {
    const inst = byProject.get(f.projectID);
    if (!inst || inst.id !== f.fileID) continue;
    lock[f.projectID] = {
      fileID: f.fileID,
      fileName: inst.fileNameOnDisk || inst.fileName,
      // CurseForge tags SHA-1 as type 1 on newer files and type 0 on older ones; match by length.
      sha1: (inst.hashes || []).find((h) => /^[0-9a-f]{40}$/i.test(h.value))?.value.toLowerCase() || '',
      url: inst.downloadUrl || '',
    };
  }
  console.log(`lock refreshed from ${instanceJson}`);
}
const sorted = Object.fromEntries(Object.entries(lock).sort(([a], [b]) => Number(a) - Number(b)));
fs.writeFileSync(LOCK, `${JSON.stringify(sorted, null, 2)}\n`);

// --- stage --------------------------------------------------------------------------------
const stage = fs.mkdtempSync(path.join(os.tmpdir(), 'skylore-server-'));
for (const t of TEMPLATES) fs.copyFileSync(path.join(SERVER, t), path.join(stage, t));
for (const t of ['start.sh']) fs.chmodSync(path.join(stage, t), 0o755);
for (const dir of SERVER_OVERRIDES) {
  const src = path.join(REPO, 'overrides', dir);
  if (!fs.existsSync(src)) continue;
  fs.cpSync(src, path.join(stage, dir), {
    recursive: true,
    filter: (p) => path.basename(p) !== '.gitkeep' && !p.includes(`${path.sep}client_scripts`),
  });
}

const modsDir = path.join(stage, 'mods');
fs.mkdirSync(modsDir, { recursive: true });
const localJars = fs.existsSync(LOCAL_MODS) ? fs.readdirSync(LOCAL_MODS).filter((n) => n.endsWith('.jar')) : [];
for (const jar of localJars) {
  if (EXCLUDE_JAR_SUBSTR.some((s) => jar.toLowerCase().includes(s))) {
    console.log(`skip ${jar}`);
    continue;
  }
  fs.copyFileSync(path.join(LOCAL_MODS, jar), path.join(modsDir, jar));
  console.log(`bundle ${jar}`);
}
if (!localJars.length) console.warn(`no jars in ${LOCAL_MODS}; first-party mods will be missing`);

// --- CurseForge mod list ------------------------------------------------------------------
const sha1Of = (file) => crypto.createHash('sha1').update(fs.readFileSync(file)).digest('hex');
const rows = [];
const dropped = [];
const unverified = [];
const notBundled = [];
const differs = [];
let bundled = 0;
for (const f of manifest.files) {
  if (clientOnly.has(f.projectID)) {
    dropped.push(clientOnly.get(f.projectID).name);
    continue;
  }
  const l = lock[f.projectID]?.fileID === f.fileID ? lock[f.projectID] : {};
  const fileName = l.fileName || `cf-${f.projectID}-${f.fileID}.jar`;
  const fallback = `https://www.curseforge.com/api/v1/mods/${f.projectID}/files/${f.fileID}/download`;
  let sha1 = l.sha1 || '-';
  const jar = path.join(SERVER_JARS, fileName);
  if (fs.existsSync(jar)) {
    // Bundle the jar the Dev instance runs. When it differs from the CurseForge file, list the
    // bundled jar's hash so the installer keeps it instead of replacing it.
    const actual = sha1Of(jar);
    if (sha1 !== '-' && actual !== sha1) differs.push(fileName);
    sha1 = actual;
    fs.copyFileSync(jar, path.join(modsDir, fileName));
    bundled++;
  } else {
    notBundled.push(fileName);
    if (sha1 === '-') unverified.push(fileName);
  }
  rows.push([sha1, fileName, l.url || fallback, fallback].join('\t'));
}
// Jars on Dev that neither manifest.json, local-mods/ nor client-only.json account for: players
// wouldn't get them either, so they belong in the manifest (regenerate it), not only on the server.
const clientOnlyFiles = new Set([...clientOnly.keys()].map((id) => lock[id]?.fileName).filter(Boolean));
const accounted = new Set([...fs.readdirSync(modsDir), ...clientOnlyFiles]);
const unaccounted = fs.existsSync(SERVER_JARS)
  ? fs.readdirSync(SERVER_JARS).filter(
      (n) => n.endsWith('.jar') && !accounted.has(n) && !EXCLUDE_JAR_SUBSTR.some((s) => n.toLowerCase().includes(s)),
    )
  : [];
fs.writeFileSync(
  path.join(stage, 'skylore-mods.tsv'),
  `# sha1\tfile name\tdownload url\tfallback url  (sha1 "-" = not verified)\n${rows.join('\n')}\n`,
);
fs.writeFileSync(
  path.join(stage, 'skylore-pack.properties'),
  `pack.version=${manifest.version}\nminecraft.version=${manifest.minecraft.version}\nneoforge.version=${neoVersion}\n`,
);

const out = path.join(REPO, 'dist', `Skylore-Server-${manifest.version}.zip`);
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.rmSync(out, { force: true });
execFileSync('zip', ['-r', '-q', '-X', out, '.'], { cwd: stage, stdio: 'inherit' });
fs.rmSync(stage, { recursive: true, force: true });

console.log(`dropped ${dropped.length} client-only mods: ${dropped.join(', ')}`);
if (unverified.length) console.log(`no SHA-1 in lock for: ${unverified.join(', ')}`);
if (!fs.existsSync(SERVER_JARS)) {
  console.warn(`no jars at ${SERVER_JARS}; the server will download all ${rows.length} CurseForge mods on first start`);
} else {
  console.log(`bundled ${bundled}/${rows.length} CurseForge jars from ${SERVER_JARS}`);
  if (notBundled.length) console.warn(`not found, server will download: ${notBundled.join(', ')}`);
  if (differs.length) console.warn(`bundled jar differs from the CurseForge file: ${differs.join(', ')}`);
  if (unaccounted.length) console.warn(`WARNING: on Dev but not in manifest.json or client-only.json: ${unaccounted.join(', ')}`);
}
console.log(`wrote ${path.relative(REPO, out)} (NeoForge ${neoVersion}, ${rows.length} CurseForge mods, ${localJars.length} local jars)`);
