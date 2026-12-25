'use strict';
// Compare component inputs only. No build, npm access, app version or release decision.
const { createHash } = require('node:crypto');
const { readFileSync } = require('node:fs');
const { resolve } = require('node:path');
const load = file => readFileSync(resolve(__dirname, '..', file));
const hash = bytes => createHash('sha256').update(bytes).digest('hex');

const runtimeId = 'mediapipe-vision', loaderKey = 'wasm-loader', wasmKey = 'wasm';
const modelId = 'pose-model', modelKey = 'lite', modelVersion = 'pose-landmarker-lite-float16-v1';
const modelUrl = 'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task';
const modelSha = '59929e1d1ee95287735ddd833b19cf4ac46d29bc7afddbbf6753c459690d574a';
function getModel(json, deps) {
  const matches = (deps.remoteAssets || []).filter(x => x.id === modelId);
  const entry = matches[0];
  if (matches.length === 1 && entry.assets?.length === 1 && entry.assets[0].key === modelKey)
    return { ...entry, url: entry.assets[0].url, sha256: entry.assets[0].sha256 };
}

// This is the existing reviewed manifest pin. A lock refresh cannot replace it.
const reviewDigest = '4a63865e369152a0b8e555c99836a1d4049a1c02b0a61d1149c7de573c38469b';
function checkInputs(read = load) {
  const problems = new Set();
  function expect(ok, label) { if (!ok) problems.add(label); }
  function bytes(file) {
    try { return read(file); }
    catch (error) { problems.add(file + ' (' + error.code + ')'); return Buffer.alloc(0); }
  }
  function json(file) {
    try { return JSON.parse(bytes(file).toString().replace(/^\uFEFF/, '')); }
    catch { problems.add(file); return {}; }
  }
  const review = json('src/mediapipe-distribution.json');
  expect(hash(JSON.stringify(review)) === reviewDigest, 'src/mediapipe-distribution.json (review)');
  const deps = json('dependencies.json');
  const lock = json('dependencies.lock.json');
  for (const [data, file] of [[deps, 'dependencies.json'], [lock, 'dependencies.lock.json']]) {
    const matching = (data.dependencies || []).filter(d => d.id === runtimeId || d.package === review.package);
    const entry = matching[0];
    expect(matching.length === 1 && entry.id === runtimeId &&
      entry.package === review.package && entry.version === review.version, file + ' (SDK)');
    if (data === lock) {
      expect(entry?.tarballSha256 === review.tarballSha256, file + ' (archive)');
    } else {
      const keys = ['module', loaderKey, wasmKey];
      expect(entry?.license === 'Apache-2.0' && entry.assets?.length === keys.length &&
        keys.every((key, i) => entry.assets.some(a => a.key === key && a.path === review.assets?.[i]?.path &&
          (key !== 'module' || a.stripSourceMapComment === true))), file + ' (license or assets)');
    }
  }
  const model = getModel(json, deps);
  expect(model?.id === modelId && model.license === 'Apache-2.0' && model.version === modelVersion &&
    model.url === modelUrl && model.sha256 === modelSha, 'model (source, license, version or SHA-256)');

  const about = json('src/app-info.json');
  const component = review.package + ' ' + review.version;
  const sources = (about.sources || []).filter(x => x.component === component);
  expect(about.includeNotices === true && sources.length === 1 && sources[0].sha256 === review.tarballSha256,
    'src/app-info.json (source)');
  for (const name of ['LICENSE', 'NOTICE']) {
    const file = 'licenses/bundled/MediaPipe-' + name + '.txt';
    const raw = bytes(file);
    const original = review.documents?.[name];
    const bundled = (about.bundled || []).filter(x => x.file === file);
    expect(original?.file === file && original.sha256 === hash(raw), file);
    expect(bundled.length === 1 && bundled[0].name === component + ' — ' + name &&
      bundled[0].sha256 === hash(raw.toString().replace(/\r\n/g, '\n').trim()), 'src/app-info.json (' + name + ')');
  }
  if (problems.size) throw new Error('MediaPipe inputs differ: ' + [...problems].join(', ') +
    '. Check the diff first. Do not refresh review hashes to clear a mismatch.');
  return { review, runtimeId, loaderKey, wasmKey, modelId, modelKey, modelSha };
}

module.exports = { checkInputs };
