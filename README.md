# Executive Function Test Website

A static, browser-based prototype for executive function testing. It currently includes the stop-go non-numeric test described in `instructions/initial-instructions.md`.

## GitHub Pages deployment

The published site is intended to be available at:

`https://em-knowles.github.io/exec-func-tests/`

The `Deploy GitHub Pages` workflow publishes `index.html`, `app.js` and `styles.css` whenever changes are pushed to `main`. It can also be started manually from the repository's **Actions** tab.

One-time repository setup is required before the first deployment:

1. Open **Settings → Pages** in the GitHub repository.
2. Under **Build and deployment**, set **Source** to **GitHub Actions**.
3. Push to `main`, or run **Deploy GitHub Pages** from the **Actions** tab.

The site URL is available from the workflow run's deployment environment after it completes. GitHub may take a few minutes to publish a first deployment.

## Run locally

Open `index.html` directly in a browser, or serve the repository from a local static server:

```powershell
python -m http.server 8000
```

Then visit `http://localhost:8000/`. Select a test with its four-letter code and set its question count:

`http://localhost:8000/?test=SGNN&n=15`

The `n` value for SGNN is limited to 4–100. For backwards compatibility, `?n=10` still runs SGNN with 10 questions. With no question count provided, SGNN runs 15 questions.

### Test codes and chaining

The `tests` query parameter specifies an ordered sequence with an individual question count for each test:

`http://localhost:8000/?tests=SGNN:15,SGNN:10`

Each test in a sequence displays its own instructions and countdown. After all tests, the page shows summaries and combined CSV results with test code and position columns. Question counts must be between 1 and 100, except SGNN which requires 4–100. Invalid, unknown, or not-yet-implemented tests are reported before the run starts.

These four-letter codes are reserved:

| Code | Test |
| --- | --- |
| `SGNN` | Stop-Go Non-Numeric |
| `SGNM` | Stop-Go Numeric |
| `NNST` | Non-Numeric Stroop |
| `NMST` | Numeric Stroop |
| `NNBK` | Non-Numeric 2-Back |
| `NMBK` | Numeric 2-Back |
| `NNSW` | Non-Numeric Switching |
| `ASST` | Arithmetic Strategy Selection |
| `NNPL` | Non-Numeric Planning |
| `NMPL` | Numeric Planning |

Only SGNN is implemented currently. For example, `?tests=SGNN:15,NMST:10` is the format for a future combined run; it will report NMST as unavailable until that test is implemented.

## Stop-go non-numeric test

- Cat, dog and mouse are Go stimuli: press Enter immediately.
- Monkey is a No-Go stimulus: do not press a key.
- Show the animal image without a visible text label beneath it.
- A blank screen appears for one second between trials.
- A trial advances to the blank screen immediately after an Enter press or timeout.
- A Go or No-Go trial times out after 3 seconds.
- The test randomises the stimuli and keeps the monkey count between the instruction limits.

After the final trial, the page shows a summary and trial table, displays the CSV data, and provides a download button.

## Test results

The CSV contains:

- `trial`
- `stimulus`
- `response`
- `shouldRespond`
- `correct`
- `reactionTimeMs`
- `outcome`

Results are intentionally not stored outside the current browser page in this initial stage.

## Architecture for future tests

- `parseTestSequence()` in `app.js` validates the URL query parameters, test codes and per-test question counts.
- `TEST_CATALOG` reserves a unique four-letter code and title for every planned test; update `implemented` when a test implementation is registered.
- `EftTestRunner` runs configured test implementations in order, starts each test, and gathers per-test results for one combined results page and CSV.
- Specific tests should subclass `BaseEftTest`, implement the test-specific instruction/trial flow, and call `finish({ rows, summary })` when done. Rows must include the shared result fields used in the combined CSV; summaries provide `correctCount`, `trialCount` and `averageReactionTimeMs`.
- `TEST_IMPLEMENTATIONS` maps implemented test codes to their classes. Add the class there and mark its catalog entry implemented to enable it in queries and chains.
- The Stop-Go implementation is `StopGoNonNumericTest`.
- Keep timing in `performance.now()` so response and timeout timings use a monotonic browser clock.