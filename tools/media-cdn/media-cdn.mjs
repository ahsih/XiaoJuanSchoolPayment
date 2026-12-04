#!/usr/bin/env node
// The site's videos on Tencent COS behind a CDN (user decision 2026-12-04). Details: docs/agents/media-cdn.md.
//
//   npm --prefix tools/media-cdn run plan               what an upload would send (no key needed)
//   npm --prefix tools/media-cdn run upload             upload new or changed videos, then write the manifest
//   npm --prefix tools/media-cdn run upload -- --accelerate   through COS global acceleration (from abroad)
//   npm --prefix tools/media-cdn run check              every manifest video on the CDN, with its size
//   npm --prefix tools/media-cdn run check -- --site    every video redirect on the live site
//   node tools/media-cdn/media-cdn.mjs dockerignore     after switching MediaCdn:BaseUrl: rewrite the .dockerignore list
//
// Each video is stored once under a content-addressed key, videos/<sha256 prefix>.<ext>: a replaced video
// gets a new address, so the CDN can cache it for a year and needs no purging. The manifest
// (xiaojuanschoolpayment.client/public/assets/media-cdn.json) maps each /assets/... path to its key and size;
// the server redirects the listed paths to the CDN once MediaCdn:BaseUrl is set in appsettings.Production.json.
// Only then does the upload also list those videos in .dockerignore, so they stay out of the Docker build.
// The COS key is read from SIDA_COS_SECRET_ID / SIDA_COS_SECRET_KEY or from ~/.sida/media-cdn.env and is
// never printed.
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const repo = path.resolve(here, '..', '..');
const clientDir = path.join(repo, 'xiaojuanschoolpayment.client');
const publicDir = path.join(clientDir, 'public');
const assetsDir = path.join(publicDir, 'assets');
const manifestFile = path.join(assetsDir, 'media-cdn.json');
const dockerignoreFile = path.join(repo, '.dockerignore');
const productionSettings = path.join(repo, 'XiaoJuanSchoolPayment.Server', 'appsettings.Production.json');
const keyFile = path.join(os.homedir(), '.sida', 'media-cdn.env');
const config = JSON.parse(fs.readFileSync(path.join(here, 'config.json'), 'utf8'));

const CONTENT_TYPES = { mp4: 'video/mp4', mov: 'video/quicktime', m4v: 'video/x-m4v', webm: 'video/webm' };
const VIDEO = /\.(mp4|mov|m4v|webm)$/i;
const CACHE_CONTROL = 'public, max-age=31536000, immutable';
const DOCKERIGNORE_START = '# media-cdn: videos served from the CDN, left out of the build (written by tools/media-cdn; do not edit)';
const DOCKERIGNORE_END = '# media-cdn end';

const [command = 'plan', ...flags] = process.argv.slice(2);
const has = (flag) => flags.includes(flag);

function fail(message) {
  console.error(message);
  process.exit(1);
}

/** Every video under public/assets as { path: '/assets/...', file, size }. */
function localVideos() {
  const found = [];
  const walk = (dir) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (entry.isFile() && VIDEO.test(entry.name)) {
        const rel = path.relative(publicDir, full).split(path.sep).join('/');
        found.push({ path: `/${rel}`, file: full, size: fs.statSync(full).size });
      }
    }
  };
  walk(assetsDir);
  return found.sort((a, b) => (a.path < b.path ? -1 : 1));
}

function sha256(file) {
  return new Promise((resolve, reject) => {
    const hash = crypto.createHash('sha256');
    fs.createReadStream(file).on('error', reject).on('data', (d) => hash.update(d)).on('end', () => resolve(hash.digest('hex')));
  });
}

async function withKeys(videos) {
  await pool(videos, 4, async (video) => {
    const ext = path.extname(video.file).slice(1).toLowerCase();
    video.key = `videos/${(await sha256(video.file)).slice(0, 24)}.${ext}`;
    video.contentType = CONTENT_TYPES[ext];
  });
  return videos;
}

async function pool(items, size, work) {
  let next = 0;
  const run = async () => {
    while (next < items.length) {
      const item = items[next++];
      await work(item);
    }
  };
  await Promise.all(Array.from({ length: Math.min(size, items.length) }, run));
}

function readManifest() {
  try {
    return JSON.parse(fs.readFileSync(manifestFile, 'utf8')).files ?? {};
  } catch (error) {
    if (error.code === 'ENOENT') return {};
    throw error;
  }
}

/** One video per line, sorted, so a diff shows exactly which videos changed. */
function writeManifest(files) {
  const lines = Object.keys(files).sort().map((p) => `  ${JSON.stringify(p)}: ${JSON.stringify({ key: files[p].key, size: files[p].size })}`);
  const text = `{\n "note": "Written by tools/media-cdn after each upload; see docs/agents/media-cdn.md.",\n "files": {\n${lines.join(',\n')}\n }\n}\n`;
  fs.writeFileSync(manifestFile, text, 'utf8');
}

/** The CDN origin the live site redirects to, from appsettings.Production.json; empty while switched off. */
function productionBaseUrl() {
  const settings = JSON.parse(fs.readFileSync(productionSettings, 'utf8'));
  return (settings.MediaCdn?.BaseUrl ?? '').trim().replace(/\/+$/, '');
}

/** Lists the manifest's videos in .dockerignore, or removes the list while the redirect is off. */
function writeDockerignore(files, switchedOn) {
  const text = fs.readFileSync(dockerignoreFile, 'utf8');
  const start = text.indexOf(DOCKERIGNORE_START);
  if (start < 0 && !switchedOn) return;
  const end = text.indexOf(DOCKERIGNORE_END);
  const before = (start >= 0 ? text.slice(0, start) : text).replace(/\n*$/, '\n');
  const after = start >= 0 && end > start ? text.slice(end + DOCKERIGNORE_END.length).replace(/^\n*/, '') : '';
  // .dockerignore patterns treat * ? [ ] and \ as special; escape them so each line matches one file.
  const escape = (p) => p.replace(/[*?[\]\\]/g, (c) => `\\${c}`);
  const block = switchedOn
    ? `\n${DOCKERIGNORE_START}\n${Object.keys(files).sort().map((p) => escape(`xiaojuanschoolpayment.client/public${p}`)).join('\n')}\n${DOCKERIGNORE_END}\n`
    : '';
  fs.writeFileSync(dockerignoreFile, `${before}${block}${after ? `\n${after}` : ''}`, 'utf8');
}

function readKey() {
  let id = process.env.SIDA_COS_SECRET_ID;
  let key = process.env.SIDA_COS_SECRET_KEY;
  if ((!id || !key) && fs.existsSync(keyFile)) {
    for (const line of fs.readFileSync(keyFile, 'utf8').split(/\r?\n/)) {
      const match = line.match(/^\s*(SIDA_COS_SECRET_ID|SIDA_COS_SECRET_KEY)\s*=\s*(.+?)\s*$/);
      if (match?.[1] === 'SIDA_COS_SECRET_ID') id ||= match[2];
      if (match?.[1] === 'SIDA_COS_SECRET_KEY') key ||= match[2];
    }
  }
  if (!id || !key) fail(`No COS key. Put SIDA_COS_SECRET_ID=... and SIDA_COS_SECRET_KEY=... in ${keyFile} (never in the repository).`);
  return { SecretId: id, SecretKey: key };
}

const mb = (bytes) => `${(bytes / 1024 / 1024).toFixed(1)} MB`;

async function plan() {
  const manifest = readManifest();
  const videos = await withKeys(localVideos());
  const send = videos.filter((v) => manifest[v.path]?.key !== v.key);
  const gone = Object.keys(manifest).filter((p) => !videos.some((v) => v.path === p));
  console.log(`${videos.length} videos (${mb(videos.reduce((s, v) => s + v.size, 0))}) under public/assets.`);
  console.log(`${videos.length - send.length} already in the manifest; ${send.length} to upload (${mb(send.reduce((s, v) => s + v.size, 0))}).`);
  for (const v of send.slice(0, 10)) console.log(`  ${v.path}`);
  if (send.length > 10) console.log(`  ... and ${send.length - 10} more`);
  if (gone.length) console.log(`${gone.length} manifest entries have no local file (kept; upload --prune removes them).`);
  console.log(`Redirect on the live site: ${productionBaseUrl() || 'off (MediaCdn:BaseUrl is empty)'}.`);
}

async function upload() {
  if (!config.bucket || !config.region) fail('Fill in bucket and region in tools/media-cdn/config.json first.');
  const { default: COS } = await import('cos-nodejs-sdk-v5');
  const cos = new COS({ ...readKey(), UseAccelerate: has('--accelerate') });
  const call = (method, params) => new Promise((resolve, reject) => cos[method](params, (err, data) => (err ? reject(err) : resolve(data))));
  const target = { Bucket: config.bucket, Region: config.region };

  const files = readManifest();
  const videos = await withKeys(localVideos());
  let uploaded = 0;
  let present = 0;
  let failed = 0;
  let sinceSave = 0;
  await pool(videos, 3, async (video) => {
    try {
      let exists = false;
      try {
        const head = await call('headObject', { ...target, Key: video.key });
        exists = Number(head.headers['content-length']) === video.size;
      } catch (error) {
        if (error.statusCode !== 404) throw error;
      }
      if (exists) present++;
      else {
        await call('uploadFile', {
          ...target,
          Key: video.key,
          FilePath: video.file,
          SliceSize: 16 * 1024 * 1024,
          ContentType: video.contentType,
          CacheControl: CACHE_CONTROL,
        });
        uploaded++;
        console.log(`uploaded ${video.path} (${mb(video.size)})`);
      }
      files[video.path] = { key: video.key, size: video.size };
      if (++sinceSave >= 20) {
        sinceSave = 0;
        writeManifest(files);
      }
    } catch (error) {
      failed++;
      console.error(`FAILED ${video.path}: ${error.code || error.statusCode || ''} ${error.message || ''}`.trim());
    }
  });

  if (has('--prune')) {
    for (const p of Object.keys(files)) if (!videos.some((v) => v.path === p)) delete files[p];
  }
  writeManifest(files);
  const baseUrl = productionBaseUrl();
  writeDockerignore(files, Boolean(baseUrl));
  console.log(`${uploaded} uploaded, ${present} already there, ${failed} failed; manifest lists ${Object.keys(files).length} videos.`);
  console.log(baseUrl
    ? `.dockerignore lists them: the next deploy serves them from ${baseUrl}.`
    : 'Redirect is off (MediaCdn:BaseUrl empty), so .dockerignore is unchanged and the site still serves its own files.');
  if (failed) process.exit(1);
}

async function check() {
  const files = readManifest();
  const entries = Object.entries(files);
  if (!entries.length) fail('The manifest is empty: nothing uploaded yet.');
  const site = has('--site');
  const cdn = (config.cdnBaseUrl || '').replace(/\/+$/, '');
  if (!cdn) fail('Fill in cdnBaseUrl in tools/media-cdn/config.json first.');
  const given = site ? flags[flags.indexOf('--site') + 1] : undefined;
  const origin = (given?.startsWith('http') ? given : config.siteOrigin).replace(/\/+$/, '');
  const encode = (p) => p.split('/').map(encodeURIComponent).join('/');
  const problems = [];
  await pool(entries, 8, async ([p, file]) => {
    const expected = `${cdn}/${encode(file.key)}`;
    try {
      if (site) {
        const res = await fetch(`${origin}${encode(p)}`, { method: 'HEAD', redirect: 'manual' });
        const location = res.headers.get('location');
        if (res.status !== 302 || location !== expected) problems.push(`${p}: ${res.status} ${location ?? ''}`);
      } else {
        const res = await fetch(expected, { method: 'HEAD', headers: { Referer: `${config.siteOrigin}/` } });
        const length = Number(res.headers.get('content-length'));
        if (res.status !== 200 || length !== file.size) problems.push(`${p}: ${res.status}, ${length} bytes, expected ${file.size}`);
      }
    } catch (error) {
      problems.push(`${p}: ${error.cause?.code || error.message}`);
    }
  });
  console.log(`${entries.length - problems.length} of ${entries.length} videos OK ${site ? `as redirects on ${origin}` : `on ${cdn}`}.`);
  for (const line of problems.sort().slice(0, 30)) console.log(`  ${line}`);
  if (problems.length > 30) console.log(`  ... and ${problems.length - 30} more`);
  if (problems.length) process.exit(1);
}

/** After switching MediaCdn:BaseUrl on or off: lists the manifest's videos in .dockerignore, or removes the list. */
function dockerignore() {
  const baseUrl = productionBaseUrl();
  writeDockerignore(readManifest(), Boolean(baseUrl));
  console.log(baseUrl ? `.dockerignore lists the manifest's videos (served from ${baseUrl}).` : '.dockerignore lists no videos (redirect off).');
}

const commands = { plan, upload, check, dockerignore };
if (!commands[command]) fail(`Unknown command ${command}; use plan, upload, check or dockerignore.`);
await commands[command]();
