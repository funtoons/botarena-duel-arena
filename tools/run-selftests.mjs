// Run the engine self-tests from Node:  node tools/run-selftests.mjs
import { runSelfTests } from '../game/src/selftest.js';

const results = runSelfTests();
for (const r of results) console.log(`${r.ok ? 'PASS' : 'FAIL'}  ${r.name} — ${r.detail}`);
const failed = results.filter((r) => !r.ok).length;
console.log(`\n${results.length - failed}/${results.length} self-tests passing`);
process.exitCode = failed ? 1 : 0;
