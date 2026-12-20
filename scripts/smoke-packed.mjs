import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdir, mkdtemp, readdir, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const scratch = process.env.RUNNER_TEMP ?? path.resolve(root, '..', '.work');
await mkdir(scratch, { recursive: true });
const temporary = await mkdtemp(path.join(scratch, 'agents-md-kit-packed-'));
const packages = [
  '@reaatech/agents-markdown',
  '@reaatech/agents-markdown-cli',
  '@reaatech/agents-markdown-linter',
  '@reaatech/agents-markdown-mcp-server',
  '@reaatech/agents-markdown-observability',
  '@reaatech/agents-markdown-parser',
  '@reaatech/agents-markdown-reporter',
  '@reaatech/agents-markdown-scaffold',
  '@reaatech/agents-markdown-validator',
];
const run = (command, args, options = {}) =>
  execFileSync(command, args, { encoding: 'utf8', ...options });

try {
  for (const name of packages) {
    run('pnpm', ['--filter', name, 'pack', '--pack-destination', temporary], {
      cwd: root,
      stdio: 'inherit',
    });
  }
  const archives = (await readdir(temporary))
    .filter((file) => file.endsWith('.tgz'))
    .map((file) => path.join(temporary, file));
  assert.equal(archives.length, packages.length);

  const consumer = path.join(temporary, 'consumer');
  await mkdir(consumer);
  await writeFile(
    path.join(consumer, 'package.json'),
    JSON.stringify({ private: true, type: 'module' }),
  );
  run('npm', ['install', '--ignore-scripts', '--no-audit', '--no-fund', ...archives], {
    cwd: consumer,
    stdio: 'inherit',
  });

  await writeFile(
    path.join(consumer, 'esm.mjs'),
    `import assert from 'node:assert/strict';
import path from 'node:path';
const names = ${JSON.stringify(packages)};
const modules = await Promise.all(names.map((name) => import(name)));
assert.equal(modules.length, 9);
for (const module of modules) assert.equal(Object.keys(module).length > 0, true);
const outputDir = path.resolve('generated');
const generated = modules[7].generateFiles({ agentType: 'mcp', agentId: 'agent', displayName: 'Agent', outputDir, skills: [{ skillId: 'safe-id', displayName: 'Safe', skillType: 'tool' }] });
assert.equal(generated.errors.length, 0);
assert.equal(generated.created.length, 2);
const blocked = modules[7].generateFiles({ agentType: 'mcp', agentId: 'agent', displayName: 'Agent', outputDir: path.resolve('blocked'), skills: [{ skillId: '../escaped', displayName: 'Bad', skillType: 'tool' }] });
assert.equal(blocked.errors.length, 1);
assert.equal(blocked.created.length, 0);
assert.throws(() => modules[7].loadTemplate('../secret'), /Template name/);
const server = modules[3].createMcpServer();
await server.close();
console.log('esm ok');
`,
  );
  run('node', ['esm.mjs'], { cwd: consumer, stdio: 'inherit' });

  await writeFile(
    path.join(consumer, 'cjs.cjs'),
    `const assert = require('node:assert/strict');
const names = ${JSON.stringify(packages)};
const modules = names.map((name) => require(name));
assert.equal(modules.length, 9);
for (const module of modules) assert.equal(Object.keys(module).length > 0, true);
assert.equal(typeof modules[1].lintFile, 'function');
assert.equal(typeof modules[2].runLintRules, 'function');
assert.equal(typeof modules[5].parseMarkdown, 'function');
assert.equal(typeof modules[6].generateHtmlReport, 'function');
assert.equal(typeof modules[8].validate, 'function');
const html = modules[6].generateHtmlReport([{ path: '<script>x</script>', errorCount: 0, warningCount: 0, infoCount: 0, findings: [] }]);
assert(!html.includes('<script>x</script>'));
console.log('cjs ok');
`,
  );
  run('node', ['cjs.cjs'], { cwd: consumer, stdio: 'inherit' });

  await writeFile(
    path.join(consumer, 'types.ts'),
    `import { VERSION, type ScaffoldConfig } from '@reaatech/agents-markdown';
import { lintFile } from '@reaatech/agents-markdown-cli';
import { runLintRules } from '@reaatech/agents-markdown-linter';
import { createMcpServer } from '@reaatech/agents-markdown-mcp-server';
import { info } from '@reaatech/agents-markdown-observability';
import { parseMarkdown } from '@reaatech/agents-markdown-parser';
import { generateHtmlReport } from '@reaatech/agents-markdown-reporter';
import { generateFiles } from '@reaatech/agents-markdown-scaffold';
import { validate } from '@reaatech/agents-markdown-validator';
const config: ScaffoldConfig = { agentType: 'mcp', agentId: 'agent', displayName: 'Agent', outputDir: 'out', skills: [] };
void config; void VERSION; void lintFile; void runLintRules; void createMcpServer; void info;
void parseMarkdown; void generateHtmlReport; void generateFiles; void validate;
`,
  );
  run(
    'pnpm',
    [
      'exec',
      'tsc',
      '--ignoreConfig',
      '--noEmit',
      '--strict',
      '--skipLibCheck',
      '--module',
      'nodenext',
      '--moduleResolution',
      'nodenext',
      '--target',
      'es2022',
      path.join(consumer, 'types.ts'),
    ],
    { cwd: root, stdio: 'inherit' },
  );

  const helpResult = spawnSync(
    process.execPath,
    [
      path.join(consumer, 'node_modules', '@reaatech', 'agents-markdown-cli', 'dist', 'cli.js'),
      '--help',
    ],
    { encoding: 'utf8', cwd: consumer },
  );
  const help = `${helpResult.stdout}${helpResult.stderr}`;
  assert.equal(helpResult.status, 0, help);
  assert.match(help, /scaffold/);
  assert.match(help, /validate/);
  const examplesResult = spawnSync(
    process.execPath,
    [
      path.join(consumer, 'node_modules', '@reaatech', 'agents-markdown-cli', 'dist', 'cli.js'),
      'examples',
      'mcp-server',
    ],
    { encoding: 'utf8', cwd: consumer },
  );
  const examplesOutput = `${examplesResult.stdout}${examplesResult.stderr}`;
  assert.equal(examplesResult.status, 0, examplesOutput);
  assert.match(examplesOutput, /Description:/);
  console.log('types, CLI, and bundled examples ok');
  console.log('Packed packages verified.');
} finally {
  await rm(temporary, { recursive: true, force: true });
}
