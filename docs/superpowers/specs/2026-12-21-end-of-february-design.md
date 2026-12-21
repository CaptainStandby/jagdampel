# Seasons that run to the end of February (#139)

## Why

Where a regulation says "Ende Februar", the season is open on 29 February in a leap
year. The data stores `02-28`, so the site would wrongly show it as closed. Next
affected date: 29 February 2028.

## Goal

An end date of `02-29` means "end of February": the last day of February in any year.
`02-28` keeps meaning a literal 28 February.

Non-goals: changing seasons whose regulation says "28. Februar", or giving the
timeline a leap-year axis.

## Approaches

1. **Allow `02-29` as an end date (chosen).** The string comparison in `inPeriod`
   already gives the right answer in leap and non-leap years, and the format stays `MM-DD`.
2. A marker such as `02-end`, or an `endOfMonth` flag. More explicit, but a second date
   format for a single entry.
3. Treat every `02-28` as end of February. Wrong for the literal dates.

## Design

- **Data:** the wolf entry in `data/states/ni.json` ends on `02-29`. According to the
  wording recorded in `notes`, it is the only `02-28` entry with an end-of-February rule.
  The regulations themselves were not re-read for this.
- **Validator:** accepts `02-29` as an end, rejects it as a start (`daysUntilStart` would
  roll it to 1 March in non-leap years).
- **Status:** no logic change expected in `computeStatus` or `monthStatus`; tests pin it.
- **Text:** an `02-29` end reads "Ende Februar" in both the period ("1. Juli – Ende
  Februar") and the status line ("noch bis Ende Februar").
- **Timeline:** the axis stays at 365 days. `02-29` is capped at the end of February, so
  the bar does not run into March.
- **Docs:** `data/schema.json` (currently says `02-28` means end of February),
  `DESIGN_SPEC.md`, and the import skill's `references/schema.md`.

## Tests

- 28 February, 29 February and 1 March, in leap and non-leap years, for an `02-29` end.
- A literal `02-28` season is closed on 29 February.
- Month status, period and status text, timeline cap, validator (end accepted, start rejected).
