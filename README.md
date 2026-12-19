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

Then visit `http://localhost:8000/`. You can change the number of trials with a query parameter, for example:

`http://localhost:8000/?n=20`

The `n` value is limited to 4–100. The default is 20.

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

- `BaseEftTest` in `app.js` owns the shared test lifecycle: instructions, countdown, trial progression, and results.
- Specific tests should subclass `BaseEftTest` and implement `showInstructions()`, trial presentation and `showResults()`.
- The stop-go implementation is `StopGoNonNumericTest`.
- Keep timing in `performance.now()` so response and timeout timings use a monotonic browser clock.
- Use query parameters for test-specific trial configuration, with validation inside `getQuestionCount()` or a future shared configuration helper.