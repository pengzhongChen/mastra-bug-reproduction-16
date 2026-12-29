import { Mastra } from '@mastra/core';
import { InMemoryStore } from '@mastra/core/storage';
import { CASES, makePipelineWorkflow, makeStrictWorkflow } from './workflows/falsy-timetravel-input';

export const mastra = new Mastra({
  workflows: {
    ...Object.fromEntries(CASES.map(testCase => [testCase.id, makePipelineWorkflow(testCase)])),
    'tt-strict-null': makeStrictWorkflow(),
  },
  storage: new InMemoryStore(),
});
