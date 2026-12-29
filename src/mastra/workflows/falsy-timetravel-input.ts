import { createStep, createWorkflow } from '@mastra/core/workflows';
import { z } from 'zod/v4';

export interface TimeTravelCase {
  id: string;
  label: string;
  target: 'first' | 'second';
  /** undefined means "omit inputData entirely" */
  inputData?: unknown;
  hasInputData: boolean;
  expected: string;
}

const FALSY: Array<{ key: string; label: string; value: unknown; text: string }> = [
  { key: 'null', label: 'null', value: null, text: 'null' },
  { key: 'zero', label: '0', value: 0, text: '0' },
  { key: 'false', label: 'false', value: false, text: 'false' },
  { key: 'empty', label: "'' (empty string)", value: '', text: '""' },
];

/**
 * Two shapes x four falsy values, plus an omitted control and a truthy control.
 *
 * `first` is the first entry of the graph, so a target of `first` goes through the
 * `replacesInput` path that #29424 changed to `!== undefined`.
 * `second` is NOT the first entry, so a target of `second` goes through the
 * `inputData &&` truthiness check that was left alone.
 */
export const CASES: TimeTravelCase[] = [
  { id: 'tt-omitted', label: 'omitted inputData', target: 'second', hasInputData: false, expected: '{"n":2}' },
  { id: 'tt-truthy', label: 'truthy inputData', target: 'second', inputData: { n: 100 }, hasInputData: true, expected: '{"n":100}' },
  ...FALSY.map(f => ({
    id: `tt-second-${f.key}`,
    label: `second (not first entry) + inputData: ${f.label}`,
    target: 'second' as const,
    inputData: f.value,
    hasInputData: true,
    expected: f.text,
  })),
  ...FALSY.map(f => ({
    id: `tt-first-${f.key}`,
    label: `first (first entry) + inputData: ${f.label}`,
    target: 'first' as const,
    inputData: f.value,
    hasInputData: true,
    expected: f.text,
  })),
];

/** `second` declares a schema that rejects `null`; passing `null` must be rejected. */
export const STRICT_CASE = { id: 'tt-strict-null' };

export function makePipelineWorkflow(testCase: TimeTravelCase) {
  /** inputData actually received, keyed by step id */
  const seen: Record<string, unknown> = {};
  let sawTarget = false;

  const first = createStep({
    id: 'first',
    inputSchema: z.any(),
    outputSchema: z.object({ n: z.number() }),
    execute: async ({ inputData }) => {
      seen.first = inputData;
      if (testCase.target === 'first') sawTarget = true;
      return { n: typeof (inputData as any)?.n === 'number' ? (inputData as any).n + 1 : 2 };
    },
  });

  const second = createStep({
    id: 'second',
    inputSchema: z.any(),
    outputSchema: z.object({ got: z.any() }),
    execute: async ({ inputData }) => {
      seen.second = inputData;
      if (testCase.target === 'second') sawTarget = true;
      return { got: inputData };
    },
  });

  const workflow = createWorkflow({
    id: testCase.id,
    inputSchema: z.any(),
    outputSchema: z.object({ got: z.any() }),
  })
    .then(first)
    .then(second)
    .commit();

  (workflow as any).seen = seen;
  (workflow as any).sawTarget = () => sawTarget;
  return workflow;
}

export function makeStrictWorkflow() {
  const seen: Record<string, unknown> = {};
  let sawTarget = false;

  const first = createStep({
    id: 'first',
    inputSchema: z.object({ n: z.number() }),
    outputSchema: z.object({ n: z.number() }),
    execute: async ({ inputData }) => {
      seen.first = inputData;
      return { n: inputData.n + 1 };
    },
  });

  const second = createStep({
    id: 'second',
    inputSchema: z.object({ n: z.number() }),
    outputSchema: z.object({ got: z.any() }),
    execute: async ({ inputData }) => {
      seen.second = inputData;
      sawTarget = true;
      return { got: inputData };
    },
  });

  const workflow = createWorkflow({
    id: STRICT_CASE.id,
    inputSchema: z.object({ n: z.number() }),
    outputSchema: z.object({ got: z.any() }),
  })
    .then(first)
    .then(second)
    .commit();

  (workflow as any).seen = seen;
  (workflow as any).sawTarget = () => sawTarget;
  return workflow;
}
