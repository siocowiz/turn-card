const path = require('node:path');
const { execFileSync } = require('node:child_process');

const cwd = path.resolve(__dirname, '../TurnCardAndroid');
const output = path.resolve(cwd, '../preview');
execFileSync('python3', ['-B', 'assemble.py', output], { cwd, stdio: 'inherit' });
console.log('Preview ready in', output);
