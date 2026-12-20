import { runLintRules } from '@reaatech/agents-markdown-linter';
import { parseMarkdown } from '@reaatech/agents-markdown-parser';
import { validate } from '@reaatech/agents-markdown-validator';
import { Bench } from 'tinybench';

const benchmark = new Bench({ time: 100 });
const small = '# Test\n\n## What this is\n\nSimple test content.';
const medium = `# Test\n\n${'Section content for parser benchmarking.\n'.repeat(300)}`;

benchmark.add('parse small markdown', async () => {
  await parseMarkdown(small, 'test.md');
});
benchmark.add('parse medium markdown', async () => {
  await parseMarkdown(medium, 'medium-test.md');
});
benchmark.add('lint small markdown', async () => {
  const document = await parseMarkdown(small, 'test.md');
  runLintRules(document);
});
benchmark.add('validate small markdown', async () => {
  const document = await parseMarkdown(small, 'test.md');
  validate(document, { strict: false });
});

await benchmark.run();
console.table(benchmark.table());
