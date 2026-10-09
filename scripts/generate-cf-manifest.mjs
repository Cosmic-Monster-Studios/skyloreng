#!/usr/bin/env node
/**
 * Build CurseForge pack manifest.json (+ modlist.html) from the live Dev instance.
 * Also resolves known CF orphans (BoP, GlitchCore, TrashSlot) onto NeoForge 1.21.1 file IDs.
 *
 * Usage: node scripts/generate-cf-manifest.mjs
 *        SKYLORE_PACK_VERSION=0.1.0 node scripts/generate-cf-manifest.mjs
 * Pack version defaults to the one already in manifest.json. If the CF API is unreachable, force-resolved
 * mods keep the pins already in manifest.json.
 * Writes: /repo/manifest.json, /repo/modlist.html
 *
 * Shaders/resource packs stay in overrides/ — never in manifest files[].
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.resolve(__dirname, '..');
const INSTANCE = process.env.SKYLORE_DEV_INSTANCE || '/mnt/storage/CF/Instances/Skylore Dev 1.21';
const JSON_PATH = path.join(INSTANCE, 'minecraftinstance.json');
const MODS = path.join(INSTANCE, 'mods');
// curse.tools proxies CurseForge under /v1 (not /v1/cf).
const API = 'https://api.curse.tools/v1';
const UA = 'Mozilla/5.0 SkylorePack/1.21.1 (manifest-gen)';

/** Disabled on disk or intentionally omitted from the ship set */
const SKIP_FILENAME_SUBSTR = [
  'chunky',
  'createimmersivetacz',
  // Dropped from the pack on 2026-10-09.
  'distanthorizons',
  'craftpresence',
  'unilib',
  'extra towers',
  'extratowers',
  'marionette',
  'moremobvariants',
];

/**
 * Forge/NeoForge twin projects the CF app lists alongside the NeoForge-only project for the
 * same jar (YUNG's Better Strongholds, YUNG's Better Dungeons, TerraBlender). Keep the NeoForge ones.
 */
const SKIP_PROJECT_IDS = new Set([465575, 510089, 563928]);

/** CF project slugs that must be on the manifest even if missing from installedAddons */
const FORCE_RESOLVE = [
  { slug: 'biomes-o-plenty', projectID: 220318, name: "Biomes O' Plenty", wantName: /BiomesOPlenty/i },
  { slug: 'glitchcore', projectID: 955399, name: 'GlitchCore', wantName: /GlitchCore/i },
  { slug: 'trashslot', projectID: 235577, name: 'TrashSlot', wantName: /trashslot/i },
  // Ships the pack-default keybinds (overrides/config/defaultoptions/keybindings.txt).
  { slug: 'default-options', projectID: 232131, name: 'Default Options', wantName: /defaultoptions/i },
];

/** Previous pin for a force-resolved mod, used when the CF API cannot be reached. */
function previousPin(entry) {
  const prior = JSON.parse(fs.readFileSync(path.join(REPO, 'manifest.json'), 'utf8'));
  const hit = (prior.files || []).find((f) => f.projectID === entry.projectID);
  if (!hit) throw new Error(`CF API unreachable and no previous pin for ${entry.slug}`);
  return {
    projectID: hit.projectID,
    fileID: hit.fileID,
    name: entry.name,
    fileName: onDiskPrefer(entry.wantName) || entry.slug,
  };
}

async function cfGet(pathname) {
  const res = await fetch(`${API}${pathname}`, {
    headers: { 'User-Agent': UA, Accept: 'application/json' },
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`CF ${pathname} ${res.status}: ${text.slice(0, 200)}`);
  }
  return res.json();
}

function isNeo121(file) {
  const gv = file.gameVersions || [];
  const name = file.fileName || '';
  // Reject Minecraft 26.x snapshot/era builds mistaken for NeoForge 1.21.1.
  if (gv.some((v) => /^26(\.|$)/.test(String(v)))) return false;
  if (/[-_]26\.\d/.test(name)) return false;
  if (!gv.includes('1.21.1')) return false;
  const neo = gv.includes('NeoForge') || /neoforge/i.test(name);
  const fabricOnly =
    gv.includes('Fabric') && !gv.includes('NeoForge') && !/neoforge/i.test(name);
  return neo && !fabricOnly;
}

function pickBest(files, preferName) {
  const hits = (files || []).filter(isNeo121);
  if (!hits.length) return null;
  if (preferName) {
    const exact = hits.find((f) => f.fileName === preferName);
    if (exact) return exact;
    const soft = hits.find((f) =>
      preferName.replace(/\.jar$/i, '').includes(f.fileName.replace(/\.jar$/i, '').slice(0, 20)),
    );
    // Prefer filename that matches on-disk jar if present
    const onDiskMatch = hits.find((f) => f.fileName === preferName);
    if (onDiskMatch) return onDiskMatch;
    const byPrefix = hits.find((f) => preferName.toLowerCase().startsWith(f.fileName.toLowerCase().slice(0, 12)));
    if (byPrefix) return byPrefix;
  }
  hits.sort((a, b) => new Date(b.fileDate) - new Date(a.fileDate));
  return hits[0];
}

async function resolveSlug(slug, preferName) {
  const search = await cfGet(
    `/mods/search?gameId=432&slug=${encodeURIComponent(slug)}`,
  );
  const mod = (search.data || [])[0];
  if (!mod) throw new Error(`No CF project for slug ${slug}`);
  // modLoaderType 6 = NeoForge. Filter by game version so recent 1.21.x+
  // releases do not bury the 1.21.1 files on page 0.
  const files = await cfGet(
    `/mods/${mod.id}/files?gameVersion=1.21.1&modLoaderType=6&pageSize=50`,
  );
  let file = pickBest(files.data || [], preferName);
  if (!file) {
    const broad = await cfGet(
      `/mods/${mod.id}/files?gameVersion=1.21.1&pageSize=50`,
    );
    file = pickBest(broad.data || [], preferName);
  }
  if (!file) throw new Error(`No NeoForge 1.21.1 file for ${slug} (project ${mod.id})`);
  return {
    projectID: mod.id,
    fileID: file.id,
    name: mod.name,
    fileName: file.fileName,
  };
}

function disabledOnDisk() {
  const names = new Set();
  for (const n of fs.readdirSync(MODS)) {
    if (n.endsWith('.jar.disabled')) names.add(n.replace(/\.disabled$/, '').toLowerCase());
    if (n.endsWith('.disabled') && n.includes('.jar')) {
      names.add(n.replace(/\.disabled$/, '').toLowerCase());
    }
  }
  return names;
}

function shouldSkipAddon(addon, disabled, onDisk) {
  const fn = (addon.fileNameOnDisk || addon.installedFile?.fileName || '').toLowerCase();
  if (!fn) return true;
  // Only jars belong in manifest.files — shaders/zips live under overrides/.
  if (!fn.endsWith('.jar')) return true;
  if (disabled.has(fn)) return true;
  if (SKIP_FILENAME_SUBSTR.some((s) => fn.includes(s))) return true;
  // The CF app keeps removed mods in installedAddons; ship only jars still in mods/.
  if (!onDisk.has(fn)) return true;
  const pid = addon.addonID || addon.projectID;
  if (!pid) return true;
  if (SKIP_PROJECT_IDS.has(pid)) return true;
  const fid = addon.installedFile?.id || addon.fileID;
  if (!fid) return true;
  return false;
}

function onDiskPrefer(re) {
  for (const n of fs.readdirSync(MODS)) {
    if (n.endsWith('.jar') && re.test(n)) return n;
  }
  return null;
}

async function main() {
  const inst = JSON.parse(fs.readFileSync(JSON_PATH, 'utf8'));
  const loader = inst.baseModLoader || {};
  const loaderId = loader.name || `neoforge-${loader.forgeVersion}`;
  const gameVersion = inst.gameVersion || '1.21.1';
  const disabled = disabledOnDisk();
  const onDisk = new Set(fs.readdirSync(MODS).map((n) => n.toLowerCase()));

  const byProject = new Map();
  const modlist = [];

  for (const addon of inst.installedAddons || []) {
    if (shouldSkipAddon(addon, disabled, onDisk)) continue;
    const projectID = addon.addonID || addon.projectID;
    const fileID = addon.installedFile.id;
    const fileName = addon.fileNameOnDisk || addon.installedFile.fileName;
    byProject.set(projectID, { projectID, fileID, required: true });
    modlist.push({ name: addon.name, fileName, projectID, fileID });
  }

  const resolvedExtra = [];
  for (const entry of FORCE_RESOLVE) {
    const { slug, wantName } = entry;
    const prefer = onDiskPrefer(wantName);
    let hit;
    try {
      hit = await resolveSlug(slug, prefer);
    } catch (err) {
      hit = previousPin(entry);
      console.warn(`kept previous pin for ${slug} (${err.message})`);
    }
    byProject.set(hit.projectID, {
      projectID: hit.projectID,
      fileID: hit.fileID,
      required: true,
    });
    resolvedExtra.push(hit);
    if (!modlist.some((m) => m.projectID === hit.projectID)) {
      modlist.push({
        name: hit.name,
        fileName: hit.fileName,
        projectID: hit.projectID,
        fileID: hit.fileID,
      });
    }
    console.log(`resolved ${slug} -> project ${hit.projectID} file ${hit.fileID} (${hit.fileName})`);
  }

  const files = [...byProject.values()].sort((a, b) => a.projectID - b.projectID);
  const prior = JSON.parse(fs.readFileSync(path.join(REPO, 'manifest.json'), 'utf8'));
  const manifest = {
    minecraft: {
      version: gameVersion,
      modLoaders: [{ id: loaderId, primary: true }],
    },
    manifestType: 'minecraftModpack',
    manifestVersion: 1,
    name: 'Skylore',
    version: process.env.SKYLORE_PACK_VERSION || prior.version,
    author: 'Skylore',
    overrides: 'overrides',
    files,
  };

  fs.writeFileSync(path.join(REPO, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n');

  const rows = modlist
    .sort((a, b) => a.name.localeCompare(b.name))
    .map(
      (m) =>
        `<li><a href="https://www.curseforge.com/minecraft/mc-mods/${m.projectID}">${escapeHtml(m.name)}</a> — <code>${escapeHtml(m.fileName)}</code> (file ${m.fileID})</li>`,
    )
    .join('\n');
  const html = `<!DOCTYPE html>
<html><head><meta charset="utf-8"><title>Skylore modlist</title></head>
<body>
<h1>Skylore</h1>
<p>${files.length} CurseForge mods · Minecraft ${gameVersion} · ${loaderId}</p>
<ul>
${rows}
</ul>
</body></html>
`;
  fs.writeFileSync(path.join(REPO, 'modlist.html'), html);

  console.log(`wrote manifest.json with ${files.length} files (${resolvedExtra.length} force-resolved)`);
  console.log(`loader ${loaderId} mc ${gameVersion}`);
}

function escapeHtml(s) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
