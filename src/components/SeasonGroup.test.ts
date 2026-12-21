import { describe, it, expect } from "vitest";
import { liveText } from "./SeasonGroup";
import { computeStatus } from "../lib/status";
import type { Season } from "../lib/seasons";

const now = new Date("2026-06-15T12:00:00Z");
const textFor = (season: Partial<Season>): string =>
  liveText(computeStatus({ key: "x", ...season } as Season, now));

describe("liveText: conditional seasons", () => {
  it("year-round with a restriction does not claim a permit is needed", () =>
    expect(
      textFor({
        type: "year-round",
        conditional: true,
        conditionNotes: "Nur zur Vermeidung von Tierseuchen",
      }),
    ).toBe("nur mit Auflagen"));

  it("no calendar (permit or plan-triggered) → nur in Ausnahmefällen", () =>
    expect(
      textFor({ type: "range", conditional: true, conditionNotes: "n" }),
    ).toBe("nur in Ausnahmefällen"));

  it("open window with a restriction → shows its end", () =>
    expect(
      textFor({
        type: "range",
        periods: [{ start: "05-01", end: "06-30" }],
        conditional: true,
        conditionNotes: "n",
      }),
    ).toBe("noch bis 30. Juni"));
});

describe("liveText: end of February", () => {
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
});
