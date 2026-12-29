import { mastra } from './src/mastra';
import { CASES } from './src/mastra/workflows/falsy-timetravel-input';

console.log('core version   =', (await import('@mastra/core/package.json', { with: { type: 'json' } })).default.version);
console.log('--- what the TARGET step receives, given the inputData passed to timeTravel() ---');

let mismatches = 0;

function describe(value: unknown): string {
  return value === undefined ? 'undefined' : JSON.stringify(value);
}

for (const testCase of CASES) {
  const workflow = mastra.getWorkflow(testCase.id) as any;
  const run = await workflow.createRun({ runId: `run-${testCase.id}` });
  const started: any = await run.start({ inputData: { n: 1 } });

  workflow.seen.first = undefined;
  workflow.seen.second = undefined;
  const args: Record<string, unknown> = { step: testCase.target };
  if (testCase.hasInputData) args.inputData = testCase.inputData;

  let status: string;
  let threw: string | undefined;
  try {
    const result: any = await run.timeTravel(args);
    status = result.status;
  } catch (error: any) {
    status = 'threw';
    threw = String(error?.message ?? error).split('\n')[0];
  }

  const received = describe(workflow.seen[testCase.target]);
  const matches = received === testCase.expected;
  if (!matches) mismatches++;
  console.log(
    `  ${testCase.label.padEnd(48)} start=${started.status} tt=${status}` +
      ` received=${received} expected=${testCase.expected}${matches ? '' : '  <- inputData ignored'}` +
      (threw ? ` threw=${threw}` : ''),
  );
}

console.log('--- strict schema that rejects null, caller passes null to a non-first-entry target ---');
{
  const workflow = mastra.getWorkflow('tt-strict-null') as any;
  const run = await workflow.createRun({ runId: 'run-strict' });
  const started: any = await run.start({ inputData: { n: 1 } });
  workflow.seen.second = undefined;

  let status: string;
  let threw: string | undefined;
  try {
    const result: any = await run.timeTravel({ step: 'second', inputData: null });
    status = result.status;
  } catch (error: any) {
    status = 'threw';
    threw = String(error?.message ?? error).split('\n')[0];
  }
  const received = describe(workflow.seen.second);
  const ok = status === 'threw';
  if (!ok) mismatches++;
  console.log(
    `  strict schema + inputData: null                     start=${started.status} tt=${status}` +
      ` received=${received} expected=(rejected)${ok ? '' : '  <- not validated'}` +
      (threw ? ` threw=${threw}` : ''),
  );
}

console.log(`\nmismatches = ${mismatches}`);
process.exit(0);
