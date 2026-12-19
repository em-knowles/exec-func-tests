"use strict";

const ANIMALS = [
  { name: "cat", symbol: "🐱" },
  { name: "dog", symbol: "🐶" },
  { name: "mouse", symbol: "🐭" },
  { name: "monkey", symbol: "🐵" }
];

const STROOP_COLOURS = [
  { name: "red", value: "#c62828" },
  { name: "green", value: "#137333" },
  { name: "blue", value: "#1967d2" },
  { name: "orange", value: "#b54708" }
];
const TEST_TIMEOUT_MS = 3000;
const INTER_TRIAL_INTERVAL_MS = 1000;
const DEFAULT_QUESTION_COUNT = 20;
const DEFAULT_QUESTION_COUNTS = {
  SGNN: 15,
  SGNM: 15,
  NNST: 10,
  NMST: 10
};
const DEFAULT_TEST_CODES = ["SGNN", "SGNM", "NMST", "NNST"];
const MAX_QUESTION_COUNT = 100;
const TEST_CATALOG = [
  { code: "SGNN", title: "Stop-Go Non-Numeric Test", implemented: true },
  { code: "SGNM", title: "Stop-Go Numeric Test", implemented: true },
  { code: "NNST", title: "Non-Numeric Stroop Test", implemented: true },
  { code: "NMST", title: "Numeric Stroop Test", implemented: true },
  { code: "NNBK", title: "Non-Numeric 2-Back Test", implemented: false },
  { code: "NMBK", title: "Numeric 2-Back Test", implemented: false },
  { code: "NNSW", title: "Non-Numeric Switching Test", implemented: false },
  { code: "ASST", title: "Arithmetic Strategy Selection Test", implemented: false },
  { code: "NNPL", title: "Non-Numeric Planning Test", implemented: false },
  { code: "NMPL", title: "Numeric Planning Test", implemented: false }
];

function parseQuestionCount(value, testCode) {
  if (!/^\d+$/.test(value)) {
    throw new Error(`Question count for ${testCode} must be a whole number.`);
  }

  const questionCount = Number(value);
  const balancedTests = ["NNST", "NMST"];
  const minimum = testCode === "SGNN" ? 4 : testCode === "SGNM" ? 3 : balancedTests.includes(testCode) ? 2 : 1;
  if (questionCount < minimum || questionCount > MAX_QUESTION_COUNT) {
    throw new Error(`${testCode} question count must be between ${minimum} and ${MAX_QUESTION_COUNT}.`);
  }
  if (balancedTests.includes(testCode) && questionCount % 2 !== 0) {
    throw new Error(`${testCode} question count must be even so both task conditions are balanced.`);
  }

  return questionCount;
}

function parseTestSequence(search) {
  const params = new URLSearchParams(search);
  const chainParam = params.get("tests");
  let sequence;

  if (chainParam !== null) {
    if (params.has("test") || params.has("n")) {
      throw new Error("Use either tests or test/n query parameters, not both.");
    }

    sequence = chainParam.split(",").map((entry) => {
      const match = /^([a-z]{4}):(\d+)$/i.exec(entry.trim());
      if (!match) {
        throw new Error(`Invalid test entry "${entry}". Use the format ACRONYM:question-count.`);
      }

      return {
        code: match[1].toUpperCase(),
        questionCount: parseQuestionCount(match[2], match[1].toUpperCase())
      };
    });
  } else if (!params.has("test") && !params.has("n")) {
    sequence = DEFAULT_TEST_CODES.map((code) => ({
      code,
      questionCount: DEFAULT_QUESTION_COUNTS[code]
    }));
  } else {
    const code = (params.has("test") ? params.get("test") : "SGNN").toUpperCase();
    const questionCountValue = params.has("n")
      ? params.get("n")
      : String(DEFAULT_QUESTION_COUNTS[code] ?? DEFAULT_QUESTION_COUNT);
    sequence = [{
      code,
      questionCount: parseQuestionCount(questionCountValue, code)
    }];
  }

  if (sequence.length === 0) {
    throw new Error("At least one test must be provided.");
  }

  const catalogByCode = new Map(TEST_CATALOG.map((test) => [test.code, test]));
  const unknownCodes = [...new Set(sequence.map(({ code }) => code).filter((code) => !catalogByCode.has(code)))];
  if (unknownCodes.length > 0) {
    throw new Error(`Unknown test acronym${unknownCodes.length > 1 ? "s" : ""}: ${unknownCodes.join(", ")}.`);
  }

  const unavailable = [...new Set(sequence
    .map(({ code }) => code)
    .filter((code) => !catalogByCode.get(code).implemented))];
  if (unavailable.length > 0) {
    const titles = unavailable.map((code) => `${code} (${catalogByCode.get(code).title})`);
    throw new Error(`These tests are not implemented yet: ${titles.join(", ")}.`);
  }

  return sequence.map((entry) => ({
    ...entry,
    title: catalogByCode.get(entry.code).title
  }));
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

function randomInteger(minimum, maximum) {
  return minimum + Math.floor(Math.random() * (maximum - minimum + 1));
}

function createNumericCalculation(isCorrect) {
  const operation = ["+", "-", "x", "÷"][randomInteger(0, 3)];
  let left;
  let right;
  let correctAnswer;

  if (operation === "+") {
    left = randomInteger(1, 20);
    right = randomInteger(1, 20);
    correctAnswer = left + right;
  } else if (operation === "-") {
    left = randomInteger(2, 20);
    right = randomInteger(1, left - 1);
    correctAnswer = left - right;
  } else if (operation === "x") {
    left = randomInteger(2, 12);
    right = randomInteger(2, 12);
    correctAnswer = left * right;
  } else {
    right = randomInteger(2, 12);
    correctAnswer = randomInteger(2, 12);
    left = right * correctAnswer;
  }

  const incorrectAnswers = [-3, -2, -1, 1, 2, 3]
    .map((offset) => correctAnswer + offset)
    .filter((answer) => answer > 0);
  const displayedAnswer = isCorrect
    ? correctAnswer
    : incorrectAnswers[randomInteger(0, incorrectAnswers.length - 1)];

  return {
    equation: `${left} ${operation} ${right} = ${displayedAnswer}`,
    shouldRespond: isCorrect
  };
}

function createStopGoNumericTrials(questionCount) {
  const maxIncorrectCount = Math.min(7, questionCount - 1);
  const incorrectCount = randomInteger(2, maxIncorrectCount);
  const shouldRespondValues = shuffle([
    ...Array(incorrectCount).fill(false),
    ...Array(questionCount - incorrectCount).fill(true)
  ]);
  const usedEquations = new Set();

  return shouldRespondValues.map((shouldRespond) => {
    let trial = createNumericCalculation(shouldRespond);
    while (usedEquations.has(trial.equation)) {
      trial = createNumericCalculation(shouldRespond);
    }
    usedEquations.add(trial.equation);
    return trial;
  });
}

function createNumericStroopTrials(questionCount) {
  const conditions = shuffle([
    ...Array(questionCount / 2).fill("numerically_largest"),
    ...Array(questionCount / 2).fill("physically_largest")
  ]);
  const fontSizeScale = Math.min(1, window.innerWidth / 480);
  const fontSizes = [28, 56, 84].map((size) => Math.round(size * fontSizeScale));
  const rankPermutations = [
    [1, 2, 0],
    [2, 0, 1]
  ];

  return conditions.map((condition) => {
    const values = shuffle(Array.from({ length: 99 }, (_, index) => index + 1))
      .slice(0, 3)
      .sort((left, right) => left - right);
    const fontRanks = rankPermutations[Math.floor(Math.random() * rankPermutations.length)];
    const choices = shuffle(values.map((value, index) => ({
      value,
      fontSize: fontSizes[fontRanks[index]]
    })));
    const correctChoice = condition === "numerically_largest"
      ? choices.reduce((largest, choice) => choice.value > largest.value ? choice : largest)
      : choices.reduce((largest, choice) => choice.fontSize > largest.fontSize ? choice : largest);

    return {
      condition,
      choices,
      correctAnswer: correctChoice.value
    };
  });
}

function createNonNumericStroopTrials(questionCount) {
  const conditions = shuffle([
    ...Array(questionCount / 2).fill("word_colour"),
    ...Array(questionCount / 2).fill("text_colour")
  ]);

  return conditions.map((condition) => {
    const wordColour = STROOP_COLOURS[Math.floor(Math.random() * STROOP_COLOURS.length)];
    const textColourOptions = STROOP_COLOURS.filter((colour) =>
      colour.name !== wordColour.name &&
      !(wordColour.name === "red" && colour.name === "orange") &&
      !(wordColour.name === "orange" && colour.name === "red"));
    const textColour = textColourOptions[Math.floor(Math.random() * textColourOptions.length)];

    return {
      condition,
      wordColour,
      textColour,
      choices: shuffle([wordColour.name, textColour.name]),
      correctAnswer: condition === "word_colour" ? wordColour.name : textColour.name
    };
  });
}

function escapeCsv(value) {
  const text = String(value ?? "");
  return `"${text.replace(/"/g, '""')}"`;
}

class BaseEftTest {
  constructor(app, testConfig, testIndex, totalTests) {
    this.app = app;
    this.testConfig = testConfig;
    this.questionCount = testConfig.questionCount;
    this.testIndex = testIndex;
    this.totalTests = totalTests;
    this.results = [];
  }

  start(onComplete) {
    this.onComplete = onComplete;
    this.showInstructions();
  }

  showInstructions() {
    throw new Error("Subclasses must implement showInstructions()");
  }

  showInstructionScreen(instructions) {
    this.app.innerHTML = `
      <section class="panel">
        <div class="progress">Test ${this.testIndex} of ${this.totalTests}</div>
        <h1>Instructions</h1>
        <p class="instructions">${instructions}</p>
        <button id="start-button" type="button">I understand — start</button>
        <p>Or press Enter to continue</p>
      </section>
    `;

    const begin = () => {
      document.removeEventListener("keydown", this.instructionEnterListener);
      this.beginCountdown();
    };
    document.getElementById("start-button").addEventListener("click", begin);
    this.instructionEnterListener = (event) => {
      if (event.key === "Enter") {
        event.preventDefault();
        begin();
      }
    };
    document.addEventListener("keydown", this.instructionEnterListener);
  }

  beginCountdown() {
    let remaining = 3;
    this.app.innerHTML = `
      <section class="panel">
        <h1>Get ready</h1>
        <div class="countdown" id="countdown">${remaining}</div>
      </section>
    `;
    window.scrollTo(0, 0);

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

  finish(result) {
    this.onComplete(result);
  }
}

class StopGoNonNumericTest extends BaseEftTest {
  constructor(app, testConfig, testIndex, totalTests) {
    super(app, testConfig, testIndex, totalTests);
    this.trialIndex = 0;
    this.trials = createRandomSequence(this.questionCount);
    this.keyListener = null;
  }

  showInstructions() {
    this.showInstructionScreen(`
      Press <span class="key">Enter</span> as quickly as possible when you see a cat,
      dog or mouse. Do not press any key when you see a monkey.
      Each image changes immediately after a response or after 3 seconds.
    `);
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
      <section class="panel" aria-label="Trial ${this.trialIndex + 1}">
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
    const responseTimes = this.results
      .filter((row) => row.reactionTimeMs !== null)
      .map((row) => row.reactionTimeMs);
    const averageReactionTimeMs = responseTimes.length
      ? Math.round(responseTimes.reduce((sum, value) => sum + value, 0) / responseTimes.length)
      : null;

    this.finish({
      rows: this.results,
      summary: {
        correctCount,
        trialCount: this.results.length,
        averageReactionTimeMs
      }
    });
  }
}

class StopGoNumericTest extends BaseEftTest {
  constructor(app, testConfig, testIndex, totalTests) {
    super(app, testConfig, testIndex, totalTests);
    this.trialIndex = 0;
    this.trials = createStopGoNumericTrials(this.questionCount);
    this.keyListener = null;
  }

  showInstructions() {
    this.showInstructionScreen(`
      Press <span class="key">Enter</span> as quickly as possible when a calculation is
      correct. Do not press any key when a calculation is incorrect. Each calculation
      changes immediately after Enter or times out after 3 seconds.
    `);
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

    const trial = this.trials[this.trialIndex];
    this.app.innerHTML = `
      <section class="panel" aria-label="Trial ${this.trialIndex + 1}">
        <div class="calculation">${trial.equation}</div>
      </section>
    `;

    this.currentTrial = {
      ...trial,
      shownAt: performance.now(),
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

    const reactionTime = responded ? Math.round(respondedAt - this.currentTrial.shownAt) : null;
    const shouldRespond = this.currentTrial.shouldRespond;
    const correct = responded ? shouldRespond : !shouldRespond;

    this.results.push({
      trial: this.trialIndex + 1,
      stimulus: this.currentTrial.equation,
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
    this.showNextTrial();
  }

  showResults() {
    const correctCount = this.results.filter((row) => row.correct === "yes").length;
    const responseTimes = this.results
      .filter((row) => row.reactionTimeMs !== null)
      .map((row) => row.reactionTimeMs);
    const averageReactionTimeMs = responseTimes.length
      ? Math.round(responseTimes.reduce((sum, value) => sum + value, 0) / responseTimes.length)
      : null;

    this.finish({
      rows: this.results,
      summary: {
        correctCount,
        trialCount: this.results.length,
        averageReactionTimeMs
      }
    });
  }
}

class NumericStroopTest extends BaseEftTest {
  constructor(app, testConfig, testIndex, totalTests) {
    super(app, testConfig, testIndex, totalTests);
    this.trialIndex = 0;
    this.trials = createNumericStroopTrials(this.questionCount);
  }

  showInstructions() {
    this.showInstructionScreen(`
      Each trial shows three different numbers. For some trials, select the number with
      the greatest numerical value. For the other trials, select the number displayed
      in the largest font. The two question types are mixed evenly.
    `);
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

    const trial = this.trials[this.trialIndex];
    const prompt = trial.condition === "numerically_largest"
      ? "Select the numerically largest number"
      : "Select the number shown in the largest font";

    this.app.innerHTML = `
      <section class="panel" aria-label="Trial ${this.trialIndex + 1}">
        <p class="stroop-prompt">${prompt}</p>
        <div class="numeric-choices">
          ${trial.choices.map((choice) => `
            <button class="numeric-choice" type="button" aria-label="Select ${choice.value}"
              style="--number-size: ${choice.fontSize}px">${choice.value}</button>
          `).join("")}
        </div>
      </section>
    `;

    this.currentTrial = {
      ...trial,
      shownAt: performance.now(),
      finished: false
    };

    this.app.querySelectorAll(".numeric-choice").forEach((button, index) => {
      button.addEventListener("click", () => {
        this.finishTrial(trial.choices[index].value, performance.now());
      });
    });
  }

  finishTrial(response, respondedAt) {
    if (!this.currentTrial || this.currentTrial.finished) return;
    this.currentTrial.finished = true;
    const correct = response === this.currentTrial.correctAnswer;

    this.results.push({
      trial: this.trialIndex + 1,
      stimulus: this.currentTrial.condition,
      response: String(response),
      shouldRespond: "",
      correct: correct ? "yes" : "no",
      reactionTimeMs: Math.round(respondedAt - this.currentTrial.shownAt),
      outcome: correct ? "correct" : "incorrect"
    });

    this.trialIndex += 1;
    this.showNextTrial();
  }

  showResults() {
    const correctCount = this.results.filter((row) => row.correct === "yes").length;
    const averageReactionTimeMs = this.results.length
      ? Math.round(this.results.reduce((sum, row) => sum + row.reactionTimeMs, 0) / this.results.length)
      : null;

    this.finish({
      rows: this.results,
      summary: {
        correctCount,
        trialCount: this.results.length,
        averageReactionTimeMs
      }
    });
  }
}

class NonNumericStroopTest extends BaseEftTest {
  constructor(app, testConfig, testIndex, totalTests) {
    super(app, testConfig, testIndex, totalTests);
    this.trialIndex = 0;
    this.trials = createNonNumericStroopTrials(this.questionCount);
  }

  showInstructions() {
    this.showInstructionScreen(`
      Each trial shows a colour word printed in a different colour. On some trials,
      select the colour named by the word. On the others, select the colour of the text.
      The two question types are evenly balanced.
    `);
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

    const trial = this.trials[this.trialIndex];
    const prompt = trial.condition === "word_colour"
      ? "Select the colour named by the word"
      : "Select the colour of the text";

    this.app.innerHTML = `
      <section class="panel" aria-label="Trial ${this.trialIndex + 1}">
        <p class="stroop-prompt">${prompt}</p>
        <div class="stroop-word" style="color: ${trial.textColour.value}">${trial.wordColour.name}</div>
        <div class="stroop-choices">
          ${trial.choices.map((choice) => `
            <button class="stroop-choice" type="button" aria-label="Select ${choice}">
              ${choice}
            </button>
          `).join("")}
        </div>
      </section>
    `;

    this.currentTrial = {
      ...trial,
      shownAt: performance.now(),
      finished: false
    };

    this.app.querySelectorAll(".stroop-choice").forEach((button, index) => {
      button.addEventListener("click", () => {
        this.finishTrial(trial.choices[index], performance.now());
      });
    });
  }

  finishTrial(response, respondedAt) {
    if (!this.currentTrial || this.currentTrial.finished) return;
    this.currentTrial.finished = true;
    const correct = response === this.currentTrial.correctAnswer;

    this.results.push({
      trial: this.trialIndex + 1,
      stimulus: this.currentTrial.condition,
      response,
      shouldRespond: "",
      correct: correct ? "yes" : "no",
      reactionTimeMs: Math.round(respondedAt - this.currentTrial.shownAt),
      outcome: correct ? "correct" : "incorrect"
    });

    this.trialIndex += 1;
    this.showNextTrial();
  }

  showResults() {
    const correctCount = this.results.filter((row) => row.correct === "yes").length;
    const averageReactionTimeMs = this.results.length
      ? Math.round(this.results.reduce((sum, row) => sum + row.reactionTimeMs, 0) / this.results.length)
      : null;

    this.finish({
      rows: this.results,
      summary: {
        correctCount,
        trialCount: this.results.length,
        averageReactionTimeMs
      }
    });
  }
}

const TEST_IMPLEMENTATIONS = {
  SGNN: StopGoNonNumericTest,
  SGNM: StopGoNumericTest,
  NNST: NonNumericStroopTest,
  NMST: NumericStroopTest
};

class EftTestRunner {
  constructor(app, sequence) {
    this.app = app;
    this.sequence = sequence;
    this.currentTestIndex = 0;
    this.completedTests = [];
  }

  start() {
    this.runNextTest();
  }

  runNextTest() {
    if (this.currentTestIndex >= this.sequence.length) {
      this.showResults();
      return;
    }

    const testConfig = this.sequence[this.currentTestIndex];
    const TestImplementation = TEST_IMPLEMENTATIONS[testConfig.code];
    const test = new TestImplementation(
      this.app,
      testConfig,
      this.currentTestIndex + 1,
      this.sequence.length
    );

    test.start((result) => {
      this.completedTests.push({
        ...testConfig,
        result
      });
      this.currentTestIndex += 1;
      this.runNextTest();
    });
  }

  showResults() {
    const csvHeaders = [
      "testIndex",
      "testCode",
      "trial",
      "stimulus",
      "response",
      "shouldRespond",
      "correct",
      "reactionTimeMs",
      "outcome"
    ];
    const allRows = this.completedTests.flatMap((test, index) => test.result.rows.map((row) => ({
      testIndex: index + 1,
      testCode: test.code,
      ...row
    })));
    const csv = [
      csvHeaders.join(","),
      ...allRows.map((row) => csvHeaders.map((header) => escapeCsv(row[header])).join(","))
    ].join("\r\n");

    const summaries = this.completedTests.map((test, index) => `
      <h2>Test ${index + 1}: ${test.title} (${test.code})</h2>
      <p><strong>${test.result.summary.correctCount}</strong> of
        <strong>${test.result.summary.trialCount}</strong> correct;
        average response time:
        ${test.result.summary.averageReactionTimeMs === null
          ? "No responses"
          : `${test.result.summary.averageReactionTimeMs} ms`}</p>
    `).join("");
    const tableRows = allRows.map((row) => `
      <tr>
        <td>${row.testIndex}</td>
        <td>${row.testCode}</td>
        <td>${row.trial}</td>
        <td>${row.stimulus}</td>
        <td>${row.response}</td>
        <td>${row.correct}</td>
        <td>${row.reactionTimeMs ?? ""}</td>
        <td>${row.outcome}</td>
      </tr>
    `).join("");

    this.app.innerHTML = `
      <section class="panel results-wrap">
        <h1>Test Run Results</h1>
        ${summaries}
        <table aria-label="Combined test run results">
          <thead>
            <tr>
              <th>Test #</th>
              <th>Test code</th>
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
      link.download = "executive-function-results.csv";
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    });
  }
}

const app = document.getElementById("app");
try {
  const sequence = parseTestSequence(window.location.search);
  new EftTestRunner(app, sequence).start();
} catch (error) {
  app.innerHTML = `
    <section class="panel">
      <h1>Test configuration error</h1>
      <p class="instructions" id="configuration-error"></p>
    </section>
  `;
  document.getElementById("configuration-error").textContent = error.message;
}
