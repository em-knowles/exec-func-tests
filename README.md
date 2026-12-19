# Executive Function Test Website

A static, browser-based prototype for executive function testing. It currently includes the stop-go non-numeric test described in `instructions/initial-instructions.md`.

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