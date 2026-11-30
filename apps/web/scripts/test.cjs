// Runs scripts/solver-test.ts without any extra tooling:
//   node scripts/test.cjs
// It transpiles the timetable library and the test to a temp folder and runs them.
const ts = require('typescript');
const fs = require('fs');
const os = require('os');
const path = require('path');

const root = path.join(__dirname, '..');
const out = fs.mkdtempSync(path.join(os.tmpdir(), 'jet-test-'));
const lib = path.join(root, 'src/lib/timetable');
const files = [
  ...fs.readdirSync(lib).filter((f) => f.endsWith('.ts') && f !== 'client.ts' && f !== 'validate.ts').map((f) => path.join(lib, f)),
  path.join(__dirname, 'solver-test.ts'),
  path.join(__dirname, 'realdata-check.ts'),
];
for (const file of files) {
  const js = ts.transpileModule(fs.readFileSync(file, 'utf8'), {
    compilerOptions: { module: 'commonjs', target: 'es2022', esModuleInterop: true },
  }).outputText.replace(/\.\.\/src\/lib\/timetable\//g, './');
  fs.writeFileSync(path.join(out, path.basename(file).replace(/\.ts$/, '.js')), js);
}
// `node scripts/test.cjs real` runs the real-data comparison instead (needs scripts/realdata-import.json)
require(path.join(out, process.argv[2] === 'real' ? 'realdata-check.js' : 'solver-test.js'));
