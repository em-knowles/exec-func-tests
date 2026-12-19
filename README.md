# Executive Function Test Website

A static, browser-based prototype for executive function testing. It currently includes the Stop-Go Non-Numeric, Stop-Go Numeric, Non-Numeric Stroop and Numeric Stroop tests described in `instructions/initial-instructions.md`.

## GitHub Pages deployment

The published site is intended to be available at:

`https://em-knowles.github.io/exec-func-tests/`

The `Deploy GitHub Pages` workflow publishes `index.html`, `app.js` and `styles.css` whenever changes are pushed to `main`. It can also be started manually from the repository's **Actions** tab.
The artifact name includes the workflow run ID and attempt number so rerunning a job cannot leave multiple identically named Pages artifacts.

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

Then visit `http://localhost:8000/`. With no query parameters, the default run is `SGNN:15`, `SGNM:15`, `NMST:10`, then `NNST:10`. To run one test, select its four-letter code and optionally set its question count:

`http://localhost:8000/?test=SGNN&n=15`

The `n` value for SGNN is limited to 4–100 and SGNM to 3–100. For backwards compatibility, `?n=10` still runs SGNN with 10 questions. When an individual test is selected without a count, SGNN and SGNM run 15 questions, while NNST and NMST run 10 each.

### Test codes and chaining

The `tests` query parameter specifies an ordered sequence with an individual question count for each test:

`http://localhost:8000/?tests=SGNN:15,SGNN:10`

Each test in a sequence displays its own instructions and countdown. After all tests, the page shows summaries and combined CSV results with test code and position columns. Question counts must be between 1 and 100, except SGNN which requires 4–100, SGNM which requires 3–100, and NNST/NMST which require even counts from 2–100. Invalid, unknown, or not-yet-implemented tests are reported before the run starts.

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

SGNN, SGNM, NNST and NMST are implemented. The example `?tests=SGNN:15,SGNM:15,NMST:10,NNST:10` runs them in sequence.

## Stop-go non-numeric test

- Cat, dog and mouse are Go stimuli: press Enter immediately.
- Monkey is a No-Go stimulus: do not press a key.
- Show the animal image without a visible text label beneath it.
- A blank screen appears for one second between trials.
- A trial advances to the blank screen immediately after an Enter press or timeout.
- A Go or No-Go trial times out after 3 seconds.
- The test randomises the stimuli and keeps the monkey count between the instruction limits.

After the final trial, the page shows a summary and trial table, displays the CSV data, and provides a download button.

## Stop-go numeric test

- Open `?test=SGNM` for the default 15-trial test.
- Each trial displays a one-step addition, subtraction, multiplication or exact division equation using integers; division uses the `÷` sign.
- Press Enter quickly when the equation is correct; do not press a key when it is incorrect.
- Equations appear in random order. The default run has 2–7 incorrect equations; custom counts (3–100) also include at least two and at most seven incorrect equations, with at least one correct equation.
- A trial advances immediately after Enter or times out after 3 seconds. A timeout counts as no response.
- Results record the equation, response, accuracy and reaction time.

## Non-numeric Stroop test

- Open `?test=NNST` for the default 10-trial test; use `?test=NNST&n=20` for a longer run.
- Each trial displays one of the colour words red, green, blue or orange in a different text colour, with two selectable colour-name buttons. Red and orange are never paired in the same trial.
- The participant selects either the colour named by the word or the colour of the text, depending on the prompt.
- The two question types are balanced and appear in random order; custom trial counts must be even and between 2 and 100.
- A trial remains visible until a button is selected. There is no timeout, and the next trial appears immediately after the response.
- Results identify the question type as `word_colour` or `text_colour` and record the selected answer, accuracy and reaction time.

## Numeric Stroop test

- Open `?test=NMST` for the default 10-trial test; use `?test=NMST&n=20` for 20 balanced trials.
- The default run is 10 trials: five ask for the numerically largest number and five ask for the number shown in the largest font, in random order.
- Each trial displays three unique integers from 1 to 99 as three selectable buttons.
- Font sizes use 28px, 56px and 84px tiers on wider screens; all tiers scale together on narrow screens. Their rank order is fully discordant with the numerical rank order.
- A trial remains visible until a number is selected. The next trial appears immediately after selection.
- Results identify each stimulus as `physically_largest` or `numerically_largest` and record the selected answer, accuracy and reaction time. Correct answers are used for scoring but are not shown in the results table or CSV. Displayed numbers and font sizes are not included in the stimulus field.
- Custom NMST question counts must be even and between 2 and 100, so the two conditions remain balanced.

Instruction screens may show generic test/run progress, without the test name or acronym. Active trial screens do not show test or trial progress. Test names and codes remain visible on the results page and in the CSV.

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
- Specific tests should subclass `BaseEftTest`, implement the test-specific instruction/trial flow, and call `finish({ rows, summary })` when done. Rows must include the shared result fields used in the combined CSV; summaries provide `correctCount`, `trialCount` and `averageReactionTimeMs`. Before adding a future test, ask the user for its default question count, then add the approved count to `DEFAULT_QUESTION_COUNTS` and its code to `DEFAULT_TEST_CODES` so it participates in the default run.
- `TEST_IMPLEMENTATIONS` maps implemented test codes to their classes. Add the class there and mark its catalog entry implemented to enable it in queries and chains.
- The Stop-Go implementation is `StopGoNonNumericTest`.
- Keep timing in `performance.now()` so response and timeout timings use a monotonic browser clock.