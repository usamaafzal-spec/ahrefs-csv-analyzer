// Simple local test (requires npm install).
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');
const filepath = path.join(__dirname, '../src/lib/ahrefs.ts');
const source = fs.readFileSync(filepath, 'utf8');
const js = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 }
}).outputText;
const mod = { exports: {} };
new Function('module', 'exports', js)(mod, mod.exports);
const { parseAhrefsRow, calculateScore } = mod.exports;
const row = parseAhrefsRow({ Keyword: 'AI invoice maker', Volume: '4,400', KD: '23', CPC: '$3.80' });
assert.equal(row.keyword, 'AI invoice maker');
assert.equal(row.volume, 4400);
assert.equal(row.kd, 23);
assert.equal(row.cpc, 3.8);
assert.ok(calculateScore(row) >= 0 && calculateScore(row) <= 100);
const missing = parseAhrefsRow({ Keywords: 'Study app', 'Search Volume': '1200' });
assert.equal(missing.kd, null);
assert.ok(calculateScore(missing) > 0);
assert.equal(parseAhrefsRow({ other: 'irrelevant' }), null);
console.log('✅ Basic CSV parser and ranking tests passed.');
