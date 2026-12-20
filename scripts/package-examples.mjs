import { cp, rm } from 'node:fs/promises';
import path from 'node:path';

const action = process.argv[2];
const packageDirectory = process.cwd();
const source = path.resolve(packageDirectory, '..', '..', 'examples');
const destination = path.join(packageDirectory, 'examples');
const excluded = new Set(['node_modules', 'dist', 'coverage', '.turbo', '.git']);

if (action === 'copy') {
  await cp(source, destination, {
    recursive: true,
    filter: (entry) => !entry.split(path.sep).some((part) => excluded.has(part)),
  });
} else if (action === 'clean') {
  await rm(destination, { recursive: true, force: true });
} else {
  throw new Error('Expected copy or clean');
}
