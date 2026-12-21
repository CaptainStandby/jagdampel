import { describe, it, expect } from "vitest";
import { seasonSegments, todayFraction, dayFraction } from "./timeline";
import type { Period, Season } from "./seasons";

const at = (iso: string) => new Date(iso);
const r2 = (n: number) => Math.round(n * 100) / 100;
const round = (segs: ReturnType<typeof seasonSegments>) =>
  segs.map((s) => ({
    leftPct: r2(s.leftPct),
    widthPct: r2(s.widthPct),
    conditional: s.conditional,
  }));

const segs = (season: Season, year = 2026) => seasonSegments(season, year);

const range = (periods: Period[], extra: Partial<Season> = {}): Season =>
  ({ key: "x", type: "range", periods, ...extra }) as Season;

describe("dayFraction", () => {
  it("01-01 → 0", () => expect(dayFraction("01-01", false, 2026)).toBe(0));
  it("12-31 inclusive end → 1.0", () =>
    expect(dayFraction("12-31", true, 2026)).toBe(1));
  it("02-29 inclusive end stops where March starts", () =>
    expect(dayFraction("02-29", true, 2026)).toBe(
      dayFraction("03-01", false, 2026),
    ));
});

describe("leap-year axis (366 days)", () => {
  it("02-29 end covers its own day; 02-28 end stops before it", () => {
    expect(dayFraction("02-29", true, 2028)).toBe(
      dayFraction("03-01", false, 2028),
    );
    expect(dayFraction("02-28", true, 2028)).toBe(
      dayFraction("02-29", false, 2028),
    );
    expect(dayFraction("02-28", true, 2028)).toBeLessThan(
      dayFraction("02-29", true, 2028),
    );
  });

  it("12-31 inclusive end → 1.0 in a leap year", () =>
    expect(dayFraction("12-31", true, 2028)).toBe(1));

  it("bars in 2028: 01-01 → 02-29 is 60 days, 01-01 → 02-28 is 59", () => {
    expect(
      round(segs(range([{ start: "01-01", end: "02-29" }]), 2028)),
    ).toEqual([{ leftPct: 0, widthPct: 16.39, conditional: false }]);
    expect(
      round(segs(range([{ start: "01-01", end: "02-28" }]), 2028)),
    ).toEqual([{ leftPct: 0, widthPct: 16.12, conditional: false }]);
  });

  it("on 29 Feb the marker is inside an Ende-Februar bar, past a 28-Februar bar", () => {
    const today = todayFraction(at("2028-02-29T12:00:00Z")) * 100;
    const [endFeb] = segs(range([{ start: "01-01", end: "02-29" }]), 2028);
    const [feb28] = segs(range([{ start: "01-01", end: "02-28" }]), 2028);
    expect(today).toBeLessThan(endFeb.leftPct + endFeb.widthPct);
    expect(today).toBeGreaterThanOrEqual(feb28.leftPct + feb28.widthPct);
  });

  it("1 March 2028 sits at day 60 of 366", () =>
    expect(todayFraction(at("2028-03-01T12:00:00Z"))).toBe(60 / 366));
});

describe("seasonSegments", () => {
  it("closed → no segments", () =>
    expect(
      seasonSegments({ key: "x", type: "closed" } as Season, 2026),
    ).toEqual([]));

  it("year-round → full bar", () =>
    expect(
      seasonSegments({ key: "x", type: "year-round" } as Season, 2026),
    ).toEqual([{ leftPct: 0, widthPct: 100, conditional: false }]));

  it("simple span 05-01 → 05-31", () =>
    expect(round(segs(range([{ start: "05-01", end: "05-31" }])))).toEqual([
      { leftPct: 32.88, widthPct: 8.49, conditional: false },
    ]));

  it("01-01 → 02-29 covers exactly January and February", () =>
    expect(round(segs(range([{ start: "01-01", end: "02-29" }])))).toEqual([
      { leftPct: 0, widthPct: 16.16, conditional: false },
    ]));

  it("wrap span 09-01 → 01-31 splits across year end", () =>
    expect(round(segs(range([{ start: "09-01", end: "01-31" }])))).toEqual([
      { leftPct: 66.58, widthPct: 33.42, conditional: false },
      { leftPct: 0, widthPct: 8.49, conditional: false },
    ]));

  it("disjoint periods → concatenated segments", () =>
    expect(
      round(
        segs(
          range([
            { start: "05-01", end: "05-31" },
            { start: "09-01", end: "01-31" },
          ]),
        ),
      ),
    ).toEqual([
      { leftPct: 32.88, widthPct: 8.49, conditional: false },
      { leftPct: 66.58, widthPct: 33.42, conditional: false },
      { leftPct: 0, widthPct: 8.49, conditional: false },
    ]));

  it("conditional flag propagates to segments", () =>
    expect(
      segs(
        range([{ start: "09-16", end: "10-31" }], { conditional: true }),
      ).every((s) => s.conditional === true),
    ).toBe(true));

  it("permit-only (conditional, no periods) → no segments", () =>
    expect(segs(range([], { conditional: true, conditionNotes: "x" }))).toEqual(
      [],
    ));
});

describe("todayFraction", () => {
  // 5 June → day-of-year 155 / 365
  it("today fraction (5 June)", () =>
    expect(r2(todayFraction(at("2026-06-05T12:00:00Z")) * 100)).toBe(42.47));
});
