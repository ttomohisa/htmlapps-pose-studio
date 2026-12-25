'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync, mkdtempSync, writeFileSync, rmSync, rmdirSync } = require('node:fs');
const { resolve, join } = require('node:path');
const { tmpdir } = require('node:os');
const { spawnSync } = require('node:child_process');
const { gzipSync } = require('node:zlib');
const root = resolve(__dirname, '..');
const load = name => readFileSync(join(root, name));
const config = JSON.parse(load('app.config.json'));
const run = (...args) => spawnSync(process.execPath, ['scripts/check-mediapipe-distribution.cjs', ...args],
  { cwd: root, encoding: 'utf8' });

test('local inputs can be checked without a build or a release decision', () => {
  const result = run('--inputs');
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /INPUTS MATCH/);
  assert.doesNotMatch(result.stdout, /DISTRIBUTION MATCH|GO\b/);
});

test('app-only edits are independent of the SDK review', () => {
  const { checkInputs } = require('./mediapipe-inputs.cjs');
  const result = checkInputs(file => {
    assert.doesNotMatch(file, /dist\/|release-gates|app\.config|CHANGELOG|index\.template/);
    return load(file);
  });
  assert.equal(result.review.version, '1.5.0');
});

test('unrelated text changes pass, individual distribution changes cannot be re-approved by the checker', () => {
  const { checkInputs } = require('./mediapipe-inputs.cjs');
  const change = (file, transform) => checkInputs(path => {
    const raw = load(path);
    if (path !== file) return raw;
    const json = JSON.parse(raw);
    transform(json);
    return Buffer.from(JSON.stringify(json, null, 4));
  });
  change('src/app-info.json', data => { data.copyright += ' '; });
  assert.throws(() => change('dependencies.lock.json', data => {
    data.dependencies[0].version = '9.0.0';
  }), /dependencies\.lock\.json/);
  assert.throws(() => change('dependencies.json', data => {
    data.dependencies[0].assets[0].path = 'other.mjs';
  }), /assets/);
  assert.throws(() => change('src/mediapipe-distribution.json', data => {
    data.embeddedModuleSha256 = 'a'.repeat(64);
  }), /review/);
  assert.throws(() => change('src/app-info.json', data => {
    data.bundled = data.bundled.filter(x => !x.name.endsWith('NOTICE'));
  }), /NOTICE/);
  assert.throws(() => checkInputs(file => file.endsWith('MediaPipe-LICENSE.txt') ?
    Buffer.from('changed') : load(file)), /LICENSE/);
});

test('report all affected inputs together without editing the evidence', () => {
  const { checkInputs } = require('./mediapipe-inputs.cjs');
  const changed = {
    'dependencies.json': data => { data.dependencies[0].version = '2.0.0'; },
    'dependencies.lock.json': data => { data.dependencies[0].tarballSha256 = '0'.repeat(64); },
    'src/app-info.json': data => { data.bundled.splice(0, 1); },
    'src/mediapipe-distribution.json': data => { data.upstream.commit = '0'.repeat(40); },
    'model.config.json': data => { data.sha256 = '1'.repeat(64); }
  };
  assert.throws(() => checkInputs(file => {
    if (file.endsWith('MediaPipe-NOTICE.txt')) return Buffer.from('changed');
    if (!changed[file]) return load(file);
    const data = JSON.parse(load(file));
    changed[file](data);
    if (data.remoteAssets) data.remoteAssets[0].assets[0].sha256 = '1'.repeat(64);
    return Buffer.from(JSON.stringify(data));
  }), error => {
    for (const field of ['dependencies.json', 'dependencies.lock.json', 'LICENSE', 'NOTICE', 'review', 'model'])
      assert.ok(error.message.includes(field), error.message);
    return true;
  });
});

test('a valid CSP on the wrong self-extractor cannot verify the pair', t => {
  const dir = mkdtempSync(join(tmpdir(), 'bk-vision-test-'));
  const other = join(dir, 'other.html');
  t.after(() => { rmSync(other, { force: true }); rmdirSync(dir); });
  const markup = load(config.build.selfExtract.output).toString();
  const payload = gzipSync('a different application').toString('base64');
  const edited = markup.replace(/(id="self-extract-payload"[^>]*>)[^<]+/, (_, prefix) => prefix + payload);
  assert.ok(edited !== markup);
  writeFileSync(other, edited);
  const result = run(config.build.output, other);
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /payload/i);
});
