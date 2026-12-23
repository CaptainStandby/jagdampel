# End-of-February Seasons Implementation Plan

> **Superseded in part.** The timeline steps below describe a fixed 365-day axis that always
> treats `02-29` as `02-28`. Commit 757a8b6 replaced that with a year-aware axis: 366 days in a
> leap year, so 29 February has its own day. `dayFraction` and `seasonSegments` now take the
> year. The current design is
> `docs/superpowers/specs/2026-12-21-end-of-february-design.md`. Do not follow the timeline
> steps here. The rest of the plan is a record of what was carried out.

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Seasons whose regulation says "Ende Februar" stay open on 29 February.

**Architecture:** `02-29` becomes a valid period end meaning "last day of February in any year". Status logic already handles it through string comparison; only the text, timeline and validator change. Then the Niedersachsen wolf entry and the docs follow.

**Tech Stack:** TypeScript, Astro, Vitest

**Spec:** `docs/superpowers/specs/2026-12-21-end-of-february-design.md`

## Global Constraints

- `02-28` keeps meaning a literal 28 February: such a season is closed on 29 February.
- `02-29` is valid only as a period end, never as a start.
- UI text for an `02-29` end is "Ende Februar", never "29. Februar".
- The timeline axis stays at 365 days.

## Review Focus

- 29 February 23:30 UTC is already 1 March in Berlin: closed (Task 1).
- 1 March in a leap year: closed, not one day late (Task 1).
- March in the overview matrix: closed for an `02-29` end (Task 1).
- A period that does not wrap the year (`01-01` to `02-29`): bar ends with February (Task 1).
- `02-29` as a start: still rejected by the validator (Task 2).

---

### Task 1: Support `02-29` as an end date in the display logic

**Files:**

- Modify: `src/lib/format.ts`, `src/lib/timeline.ts`, `src/lib/seasons.ts` (comment on `Period.end`)
- Test: `src/lib/status.test.ts`, `src/lib/format.test.ts`, `src/lib/timeline.test.ts`, `src/components/SeasonGroup.test.ts`

**Interfaces:**

- Produces: unchanged signatures. `formatMonthDay("02-29")` returns `"Ende Februar"`; `dayFraction("02-29", true)` equals `dayFraction("02-28", true)`.

- [ ] **Step 1: Pin the status behaviour in `status.test.ts`**

```ts
describe("end of February (02-29) vs literal 28 February", () => {
  const kindOn = (end: string, iso: string) =>
    computeStatus(range([{ start: "07-01", end }]), at(iso)).kind;

  it.each([
    ["02-29", "2027-02-28T12:00:00Z", "open"],
    ["02-29", "2027-03-01T12:00:00Z", "closed"],
    ["02-29", "2028-02-28T12:00:00Z", "open"],
    ["02-29", "2028-02-29T12:00:00Z", "open"],
    ["02-29", "2028-02-29T23:30:00Z", "closed"], // 1 March in Berlin
    ["02-29", "2028-03-01T12:00:00Z", "closed"],
    ["02-28", "2028-02-28T12:00:00Z", "open"],
    ["02-28", "2028-02-29T12:00:00Z", "closed"],
  ])("end %s at %s → %s", (end, iso, kind) =>
    expect(kindOn(end, iso)).toBe(kind),
  );

  it("overview: open in February, closed in March", () => {
    const season = range([{ start: "07-01", end: "02-29" }]);
    expect(monthStatus(season, 2)).toBe("open");
    expect(monthStatus(season, 3)).toBe("closed");
  });
});
```

- [ ] **Step 2: Run it**

Run: `npx vitest run src/lib/status.test.ts`
Expected: PASS without code changes. A failure means the design's premise is wrong: stop and report.

- [ ] **Step 3: Write the failing text and timeline tests**

```ts
// format.test.ts, in describe("formatMonthDay")
it("02-29 → Ende Februar", () =>
  expect(formatMonthDay("02-29")).toBe("Ende Februar"));
it("02-28 stays a literal date", () =>
  expect(formatMonthDay("02-28")).toBe("28. Februar"));

// format.test.ts, in describe("formatPeriod")
it("renders an end-of-February span", () =>
  expect(formatPeriod({ start: "07-01", end: "02-29" })).toBe(
    "1. Juli – Ende Februar",
  ));

// timeline.test.ts, in describe("dayFraction")
it("02-29 inclusive end stops where March starts", () =>
  expect(dayFraction("02-29", true)).toBe(dayFraction("03-01")));

// timeline.test.ts, in describe("seasonSegments")
it("01-01 → 02-29 covers exactly January and February", () =>
  expect(
    round(seasonSegments(range([{ start: "01-01", end: "02-29" }]))),
  ).toEqual([{ leftPct: 0, widthPct: 16.16, conditional: false }]));

// SeasonGroup.test.ts, new describe
it("live text for an end-of-February season", () =>
  expect(
    liveText(
      computeStatus(
        {
          key: "x",
          type: "range",
          periods: [{ start: "07-01", end: "02-29" }],
        } as Season,
        new Date("2028-02-29T12:00:00Z"),
      ),
    ),
  ).toBe("noch bis Ende Februar"));
```

- [ ] **Step 4: Run them to verify they fail**

Run: `npx vitest run src/lib/format.test.ts src/lib/timeline.test.ts src/components/SeasonGroup.test.ts`
Expected: FAIL on every new test except "02-28 stays a literal date".

- [ ] **Step 5: Implement**

`formatMonthDay` returns `"Ende Februar"` for `"02-29"`. `dayFraction` treats `"02-29"` as `"02-28"`. Document the `02-29` meaning on `Period.end` in `seasons.ts` and in the two functions' comments.

- [ ] **Step 6: Run the tests again, then commit**

Run: `npm test`
Expected: PASS

```bash
git add src/lib src/components/SeasonGroup.test.ts
git commit -m "feat: support end-of-February season ends (#139)"
```

### Task 2: Accept `02-29` in the data, use it for the NI wolf, update the docs

**Files:**

- Modify: `src/lib/dataValidation.ts`, `data/states/ni.json`, `data/schema.json`, `DESIGN_SPEC.md`, `.claude/skills/jagdzeiten-import/references/schema.md`, `.claude/skills/jagdzeiten-import/references/extraction-prompt.md`
- Test: `src/lib/dataValidation.test.ts`

**Interfaces:**

- Consumes: Task 1's handling of `02-29` ends.
- Produces: `validateData` reports `02-29` only when it is a period start.

- [ ] **Step 1: Replace the test "flags a 02-29 boundary (no leap-day handling)"**

```ts
const withPeriod = (start: string, end: string) =>
  run({
    states: [
      withState([
        { key: "reh/bock", type: "range", periods: [{ start, end }] },
      ]),
    ],
  });

it("accepts 02-29 as an end (end of February)", () =>
  expect(has(withPeriod("01-01", "02-29"), /02-29/)).toBe(false));

it("flags 02-29 as a start", () =>
  expect(has(withPeriod("02-29", "04-30"), /02-29/)).toBe(true));
```

- [ ] **Step 2: Run it to verify it fails**

Run: `npx vitest run src/lib/dataValidation.test.ts`
Expected: FAIL on "accepts 02-29 as an end"; "flags 02-29 as a start" passes.

- [ ] **Step 3: Relax the validator**

Check only `period.start`. Message: `'<key>' starts on 02-29 — only valid as an end (end of February)`. Update the comment: a start would roll to 1 March in non-leap years.

- [ ] **Step 4: Change the data**

In `data/states/ni.json`, the `wolf` period becomes `{ "start": "07-01", "end": "02-29" }`. No other entry changes.

- [ ] **Step 5: Update the docs with one rule**

The rule: "28. Februar" is stored as `02-28` and excludes 29 February; "Ende Februar", "letzter Tag des Februars" and "Ablauf des Monats Februar" are stored as `02-29`, valid only as an end.

- `data/schema.json`: the description of `end`, replacing "'02-28' denotes end of February per the regulation wording."
- `DESIGN_SPEC.md`: both bullets that say "no leap-day handling".
- `references/schema.md`: a new row in the pattern catalogue; remove the "Leap day" known gap.
- `references/extraction-prompt.md`: next to "Dates as `MM-DD`".

- [ ] **Step 6: Verify everything**

Run: `npm test && npm run lint && npm run format:check && npm run build`
Expected: all pass.

Run: `git grep -nE "leap-day handling|29-Feb handling" -- . ':!docs/superpowers'`
Expected: no output.

Run: `git grep -n '"02-29"' -- data`
Expected: only the wolf entry in `data/states/ni.json`.

- [ ] **Step 7: Commit**

```bash
git add src/lib/dataValidation.ts src/lib/dataValidation.test.ts data DESIGN_SPEC.md .claude/skills/jagdzeiten-import
git commit -m "fix(data): keep the NI wolf season open on 29 February (#139)"
```
