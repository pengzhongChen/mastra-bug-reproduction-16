# mastra-bug-reproduction-16

Minimal reproduction for: `run.timeTravel()` silently ignores a falsy `inputData`
(`null` / `0` / `false` / `''`) for any target step that is **not** the first entry of
the execution graph, and skips that step's `inputSchema` validation for the same values.

## Requirements

- Node.js 20+ (verified on v24.24.0)
- npm

## Run

```bash
npm install
npm run repro
```

## What it does

For each case it builds `first -> second`, starts a run, then calls
`run.timeTravel({ step, inputData })` and prints what the **target** step actually received.

- `second` targets exercise the `inputData &&` truthiness check in
  `createTimeTravelExecutionParams` (`packages/core/src/workflows/utils.ts`).
- `first` targets are the control: the first-entry path uses `inputData !== undefined`
  (changed for #29424) and delivers falsy values correctly.
- The last case gives `second` a strict `inputSchema` that rejects `null` and passes
  `inputData: null`, to show that validation is skipped as well.

## Actual output (`@mastra/core` 1.91.0)

```
core version   = 1.91.0
--- what the TARGET step receives, given the inputData passed to timeTravel() ---
  omitted inputData                                start=success tt=success received={"n":2} expected={"n":2}
  truthy inputData                                 start=success tt=success received={"n":100} expected={"n":100}
  second (not first entry) + inputData: null       start=success tt=success received={"n":2} expected=null  <- inputData ignored
  second (not first entry) + inputData: 0          start=success tt=success received={"n":2} expected=0  <- inputData ignored
  second (not first entry) + inputData: false      start=success tt=success received={"n":2} expected=false  <- inputData ignored
  second (not first entry) + inputData: '' (empty string) start=success tt=success received={"n":2} expected=""  <- inputData ignored
  first (first entry) + inputData: null            start=success tt=success received=null expected=null
  first (first entry) + inputData: 0               start=success tt=success received=0 expected=0
  first (first entry) + inputData: false           start=success tt=success received=false expected=false
  first (first entry) + inputData: '' (empty string) start=success tt=success received="" expected=""
--- strict schema that rejects null, caller passes null to a non-first-entry target ---
  strict schema + inputData: null                     start=success tt=success received={"n":2} expected=(rejected)  <- not validated

mismatches = 5
```

Also reproduced on `@mastra/core` 1.92.0-alpha.19 and against source HEAD `709d7fde`.

## Expected output

Every `received=` matches its `expected=`, and the strict case throws
`Invalid inputData` instead of returning `success`:

```
mismatches = 0
```
