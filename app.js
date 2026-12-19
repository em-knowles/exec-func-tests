"use strict";

const ANIMALS = [
  { name: "cat", symbol: "🐱" },
  { name: "dog", symbol: "🐶" },
  { name: "mouse", symbol: "🐭" },
  { name: "monkey", symbol: "🐵" }
];

const TEST_TIMEOUT_MS = 3000;
const INTER_TRIAL_INTERVAL_MS = 1000;

function getQuestionCount() {
  const params = new URLSearchParams(window.location.search);
  const requested = Number.parseInt(params.get("n") || "20", 10);
  if (!Number.isFinite(requested)) return 20;
  return Math.min(100, Math.max(4, requested));
}

function shuffle(items) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function createRandomSequence(questionCount) {
  const lowerBound = Math.max(1, Math.ceil(questionCount / 10 + 1));
  const upperBound = Math.floor(questionCount / 2);
  const monkeyCount = lowerBound <= upperBound
    ? lowerBound + Math.floor(Math.random() * (upperBound - lowerBound + 1))
    : upperBound;

  const sequence = [
    ...Array(monkeyCount).fill("monkey"),
    ...Array(questionCount - monkeyCount).fill(null)
  ];

  const nonMonkeyAnimals = ANIMALS.filter((animal) => animal.name !== "monkey");
  const result = sequence.map((animalName) => {
    if (animalName === "monkey") {
      return ANIMALS.find((animal) => animal.name === "monkey");
    }
    return nonMonkeyAnimals[Math.floor(Math.random() * nonMonkeyAnimals.length)];
  });

  return shuffle(result);
}

function escapeCsv(value) {
  const text = String(value ?? "");
  return `"${text.replace(/"/g, '""')}"`;
}

class BaseEftTest {
  constructor(app, questionCount) {
    this.app = app;
    this.questionCount = questionCount;
    this.results = [];
  }

  start() {
    this.showInstructions();
  }

  showInstructions() {
    throw new Error("Subclasses must implement showInstructions()");
  }

  beginCountdown() {
    let remaining = 3;
    this.app.innerHTML = `
      <section class="panel">
        <h1>Get ready</h1>
        <div class="countdown" id="countdown">${remaining}</div>
      </section>
    `;

    const timer = window.setInterval(() => {
      remaining -= 1;
      const countdown = document.getElementById("countdown");
      if (remaining > 0) {
        countdown.textContent = String(remaining);
      } else {
        countdown.textContent = "Go";
        window.clearInterval(timer);
        window.setTimeout(() => this.beginTrials(), 500);
      }
    }, 1000);
  }

  showResults() {
    throw new Error("Subclasses must implement showResults()");
  }
}

class StopGoNonNumericTest extends BaseEftTest {
  constructor(app, questionCount) {
    super(app, questionCount);
    this.trialIndex = 0;
    this.trials = createRandomSequence(questionCount);
    this.keyListener = null;
  }

  showInstructions() {
    this.app.innerHTML = `
      <section class="panel">
        <h1>Stop-Go Non-Numeric Test</h1>
        <p class="instructions">
          Press <span class="key">Enter</span> as quickly as possible when you see a cat,
          dog or mouse. Do not press any key when you see a monkey.
          Each image changes immediately after a response or after 3 seconds.
        </p>
        <button id="start-button" type="button">I understand — start</button>
        <p>Or press Enter to continue</p>
      </section>
    `;

    document.getElementById("start-button").addEventListener("click", () => {
      if (this.instructionEnterListener) {
        document.removeEventListener("keydown", this.instructionEnterListener);
      }
      this.beginCountdown();
    });
    this.waitForInstructionEnter();
  }

  waitForInstructionEnter() {
    this.instructionEnterListener = (event) => {
      if (event.key === "Enter") {
        document.removeEventListener("keydown", this.instructionEnterListener);
        this.beginCountdown();
      }
    };
    document.addEventListener("keydown", this.instructionEnterListener);
  }

  beginTrials() {
    this.trialIndex = 0;
    this.results = [];
    this.showNextTrial();
  }

  showNextTrial() {
    if (this.trialIndex >= this.trials.length) {
      this.showResults();
      return;
    }

    const animal = this.trials[this.trialIndex];
    this.app.innerHTML = `
      <section class="panel" aria-label="Stop-Go trial ${this.trialIndex + 1}">
        <div class="progress">Trial ${this.trialIndex + 1} of ${this.questionCount}</div>
        <div class="animal" role="img" aria-label="${animal.name}">${animal.symbol}</div>
      </section>
    `;

    const shownAt = performance.now();
    this.currentTrial = {
      animal,
      shownAt,
      responded: false,
      finished: false
    };

    this.keyListener = (event) => {
      if (event.key !== "Enter" || this.currentTrial.finished) return;
      event.preventDefault();
      this.finishTrial(true, performance.now());
    };
    document.addEventListener("keydown", this.keyListener);

    this.timeout = window.setTimeout(() => {
      if (!this.currentTrial.finished) {
        this.finishTrial(false, performance.now());
      }
    }, TEST_TIMEOUT_MS);
  }

  finishTrial(responded, respondedAt) {
    if (!this.currentTrial || this.currentTrial.finished) return;
    this.currentTrial.finished = true;
    document.removeEventListener("keydown", this.keyListener);
    window.clearTimeout(this.timeout);

    const reactionTime = responded
      ? Math.round(respondedAt - this.currentTrial.shownAt)
      : null;
    const shouldRespond = this.currentTrial.animal.name !== "monkey";
    const correct = responded ? shouldRespond : !shouldRespond;

    this.results.push({
      trial: this.trialIndex + 1,
      stimulus: this.currentTrial.animal.name,
      response: responded ? "enter" : "none",
      shouldRespond: shouldRespond ? "yes" : "no",
      correct: correct ? "yes" : "no",
      reactionTimeMs: reactionTime,
      outcome: !responded && !shouldRespond
        ? "correct_no_go"
        : responded && shouldRespond
          ? "correct_go"
          : responded
            ? "false_go"
            : "miss"
    });

    this.trialIndex += 1;
    this.app.innerHTML = "";
    window.setTimeout(() => this.showNextTrial(), INTER_TRIAL_INTERVAL_MS);
  }

  showResults() {
    const correctCount = this.results.filter((row) => row.correct === "yes").length;
    const goReactionTimes = this.results
      .filter((row) => row.response === "enter")
      .map((row) => row.reactionTimeMs);
    const averageReactionTime = goReactionTimes.length
      ? Math.round(goReactionTimes.reduce((sum, value) => sum + value, 0) / goReactionTimes.length)
      : null;

    const tableRows = this.results.map((row) => `
      <tr>
        <td>${row.trial}</td>
        <td>${row.stimulus}</td>
        <td>${row.response}</td>
        <td>${row.correct}</td>
        <td>${row.reactionTimeMs ?? ""}</td>
        <td>${row.outcome}</td>
      </tr>
    `).join("");

    const headers = [
      "trial",
      "stimulus",
      "response",
      "shouldRespond",
      "correct",
      "reactionTimeMs",
      "outcome"
    ];
    const csvLines = [
      headers.join(","),
      ...this.results.map((row) => headers.map((header) => escapeCsv(row[header])).join(","))
    ];
    const csv = csvLines.join("\r\n");

    this.app.innerHTML = `
      <section class="panel results-wrap">
        <h1>Results</h1>
        <p><strong>${correctCount}</strong> of <strong>${this.results.length}</strong> correct</p>
        <p><strong>Average Enter response time:</strong>
          ${averageReactionTime === null ? "No responses" : `${averageReactionTime} ms`}</p>
        <table aria-label="Stop-Go results">
          <thead>
            <tr>
              <th>Trial</th>
              <th>Stimulus</th>
              <th>Response</th>
              <th>Correct</th>
              <th>Reaction time (ms)</th>
              <th>Outcome</th>
            </tr>
          </thead>
          <tbody>${tableRows}</tbody>
        </table>
        <textarea id="csv-output" class="csv-block" readonly aria-label="CSV results">${csv}</textarea>
        <p><button id="export-button" type="button">Export CSV</button></p>
      </section>
    `;

    document.getElementById("export-button").addEventListener("click", () => {
      const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = "stop-go-results.csv";
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    });
  }
}

const app = document.getElementById("app");
const test = new StopGoNonNumericTest(app, getQuestionCount());
test.start();
