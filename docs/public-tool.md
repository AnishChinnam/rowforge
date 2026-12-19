# Public CSV cleaner

[Open RowForge](https://anishchinnam.github.io/rowforge/#file-tool) and choose a CSV with a header row. The browser guesses the email column. Change it in the selector to rerun validation. Download the first valid record per normalized email. Case and surrounding whitespace do not affect duplicate detection.

The editor parses UTF-8 input locally, including quoted newlines and commas. It rejects inconsistent record widths and malformed quotes. The email check is a syntax heuristic and cannot prove delivery. Export prefixes common spreadsheet formula triggers with an apostrophe, which can change phone numbers and other formula-like text.

Limits are 5 MB, 50,000 data rows, 200 columns and 250,000 cells including headers. These bounds apply to the browser tool only. The [worker benchmark](scale.md) concerns the separate self-hosted pipeline.

The page stores a resettable count of export clicks in local storage. File contents remain in memory until cleared or the page closes. The counter does not measure distinct users or confirmed saves, and no analytics endpoint receives visitor data. Run the parser tests with `node --test tests/local-csv.test.mjs`.
