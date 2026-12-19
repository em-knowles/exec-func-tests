# Summary
Create a website that can run executive function tests and record the results for later data analysis.
Executive function tests will be defined with parameters to modify conditions within a test. A description of various executive function tests will follow this summary.
The website will be html with javascript to execute the tests and record the results. The website will be hosted at https://em-knowles.github.io/exec-func-tests/ using GitHub Pages. A GitHub Actions workflow will deploy the static site files whenever the main branch is updated. The repository's Pages source must be set to GitHub Actions under Settings > Pages. Query string parameters select a test by a unique four-letter code and specify its question count. A sequence of tests can be specified in order, with a separate count for each test.
The current repo will be used.
Please as you are working add documentation that will allow future agents to build on this work with minimal human guidance. 

## Overview of executive function tests (EFT)
EFTs present information on the screen and simultaneously start a timer. Some tests are passed when the user does not respond; some tests are passed when the user responds with a specific answer (which could be from multiple choice or freeform text entry).

Because some tests are passed when the user does not respond, time outs are also an important part of the testing framework.
We will want to store information about parsing time (time from the question appearing to the first key stroke), and if more than one key stroke is required we will want to know the total time to answer fromt the question appearing to the final key stroke. 

Each test should begin with an instruction screen, the user will need to press return if they understand and then there will be a countdown to the first question. The test will consist of n questions where n is specified in the query string. When a sequence is configured, each test runs in order, with its own instruction screen and countdown. The test runner collects each test's results and displays a combined results page and CSV after the final test.


### Storing the results of a test
For now, storing the test results is not a problem I want to solve. For the first iteration of this project, all that matters is proof of concept of the UX elements.

### Expected outcome of this first stage of work
A single working type of EFT which can be iterated on before working on further tests. This test will be the stop-go non numeric test.
The specific non numeric test should be made of a shared base EFT framework, along with specific subclass elements that will make the modifications required for this specific test.

For now, the output of the test should be returned as a results page which includes the test results as a section of csv data along with an export button that saves the results data as a downloadable file.

### Current implementation status
The current website implements the Stop-Go Non-Numeric Test (`SGNN`), Stop-Go Numeric Test (`SGNM`), Non-Numeric Stroop Test (`NNST`) and Numeric Stroop Test (`NMST`). They extend the shared EFT base class and can be selected individually or included in an ordered test sequence. A completed sequence produces one combined results page and downloadable CSV. Other tests listed below are planned and have reserved codes, but are not yet implemented. Participant instruction screens may show generic sequence progress, but must not display the test name or acronym. Active trial screens must not show sequence or trial progress text or the test name/code. Test names and codes may appear on the post-run results page and in the exported data.


## A list of the various types of EFT

### Four-letter test codes
Every test type has a unique, reserved, four-letter code used in query strings:

| Code | Test |
| --- | --- |
| `SGNN` | Stop-Go Non-Numeric Test |
| `SGNM` | Stop-Go Numeric Test |
| `NNST` | Non-Numeric Stroop Test |
| `NMST` | Numeric Stroop Test |
| `NNBK` | Non-Numeric 2-Back Test for Working Memory |
| `NMBK` | Numeric 2-Back Test for Working Memory |
| `NNSW` | Non-Numeric Switching Test |
| `ASST` | Arithmetic Strategy Selection Test for Cognitive Flexibility |
| `NNPL` | Non-Numeric Planning Test |
| `NMPL` | Numeric Planning Test |

Codes must remain unique. A single test uses `?test=SGNN&n=15`. A test sequence uses `?tests=SGNN:15,SGNM:15,NMST:10,NNST:10`, where each comma-separated entry is a code followed by a colon and that test's question count. With no test query parameters, run the default sequence in this order: SGNN with 15 questions, SGNM with 15, NMST with 10, and NNST with 10. When one test is selected without a count, use that test's default count (SGNN and SGNM 15; NMST and NNST 10). The previous `?n=10` form remains an alias for `?test=SGNN&n=10`. Question counts must be whole numbers from 1 to 100, except SGNN which requires at least 4, SGNM which requires at least 3, and NNST/NMST which require an even count from 2 to 100. The two conditions for NNST and NMST are split evenly. Reject unknown codes, invalid counts, and any sequence containing a test that is not implemented; do not silently substitute a different test.

The shared test runner must run sequence entries in the requested order. Each test presents its own instructions and countdown. After all tests finish, show a combined results page and export one CSV that includes the test code and test position for every trial.

The test architecture separates orchestration from test behavior: `EftTestRunner` handles the ordered sequence and combined results; `BaseEftTest` provides the shared lifecycle and completion callback; `TEST_CATALOG` reserves codes and names; `TEST_IMPLEMENTATIONS` maps implemented codes to concrete subclasses. To add a test, ask the user for its default number of trials, then implement a `BaseEftTest` subclass, register it in `TEST_IMPLEMENTATIONS` and `DEFAULT_TEST_CODES`, add its approved default to `DEFAULT_QUESTION_COUNTS`, and mark its catalog entry implemented. Each implementation must finish with trial rows and a common summary (`correctCount`, `trialCount`, and `averageReactionTimeMs`); rows should use the shared CSV fields where applicable.
### Stop-Go Non-Numeric Test
A stop-go non numeric test will show a selection of images, for example cat, dog, mouse, monkey, without displaying the animal's name under each image. The participant will be asked to press enter/return key as quickly as possible if the animal is not a monkey but should press nothing if they see a monkey. There will need to be a timer from the moment the image appears to the moment a key is pressed, the images should appear at random and there should be n images in the test. The image will change immediately if a key is pressed and will time out for a non key press after 3 seconds. The screen will be blank for 1 second between trials so that consecutive identical images are distinguishable. There should be at least max(n/10+1,1) but not more than n/2 monkey images within the n images.

### Stop-Go Numeric Test
The Stop-Go Numeric Test (`SGNM`) displays one-step addition, subtraction, multiplication or exact division equations using integers. Use `+`, `-`, `x` and `÷` as the displayed operation symbols. Press Enter as quickly as possible when an equation is correct; do not respond when it is incorrect. Questions appear in random order. The default test has 15 trials and contains between 2 and 7 incorrect equations. A query-string-configured count must be between 3 and 100; it must contain at least two and no more than seven incorrect equations, and at least one correct equation. Each trial remains visible until Enter is pressed or 3 seconds elapse; the next equation appears immediately after either event. Record the equation, response or non-response, whether the response was correct, and reaction time for key presses. Use positive integer operands, addition and subtraction operands from 1 to 20, multiplication operands from 2 to 12, and exact integer division with divisor and quotient from 2 to 12. Incorrect equations must show a positive integer result different from the correct answer.


### Non-numeric Stroop Test
A non-numeric Stroop test (NNST) displays one of the colour words red, green, blue or orange in a font colour that does not match the word. Red and orange must never be paired in the same trial. The participant selects one of two colour-name buttons: the word's colour on half the questions, or the text's font colour on the other half. The two question types appear in random order. The default test has 10 questions (five of each type); a query-string-configured count must be an even number from 2 to 100 and is split evenly between the two types. Each trial remains visible until the participant selects a button; there is no timeout. The timer starts when the word appears and ends when the participant selects an answer, after which the next trial appears immediately. In the results, the stimulus field must use `word_colour` or `text_colour`; do not include separate condition or correct-answer fields. Record the selected colour, accuracy and reaction time for each question.

### Numeric Stroop Test
A numeric Stroop test (NMST) will show three different positive integers, each from 1 to 99, as three selectable buttons. On screens at least 480 pixels wide, use font sizes of 28, 56 and 84 pixels; scale all three sizes by the same factor on narrower screens. The font-size ranks must be fully discordant with the numerical ranks: for each number, its numerical rank must differ from its font-size rank. The participant will be asked to select the numerically largest number on half the trials and the number shown in the largest font on the other half. The two conditions will appear in random order. The default test has 10 trials (five per condition); a query-string-configured trial count must be an even number from 2 to 100 and will be split evenly between the conditions. Each trial remains visible until the participant selects a number; there is no timeout specified for this test. The reaction-time timer starts when the numbers appear and ends when a selection is made, after which the next trial appears immediately. In the results, the stimulus field must use the condition value `physically_largest` or `numerically_largest`; do not include separate condition or correct-answer fields. Do not list the displayed numbers or font sizes. Record the selected number, accuracy, and reaction time for each trial. The correct answer is used for scoring but is not included in the results.

### Non-numeric 2-back test for Working memory 
The non-numeric 2-back test will display a sequence of uppercase letters, one at a time, in the centre of the screen. Each letter will appear for 500 milliseconds, followed by a blank screen for 2,500 milliseconds before the next letter appears. Participants must remember the sequence and press the spacebar whenever the current letter matches the letter displayed exactly two positions earlier. No response is required if the letters do not match. The first two letters will not require a response. The test will have 20 assessment trials, with matching letters appearing approximately 30% of the time. The timer will record the time between the appearance of each letter and the participant's response. A record will be kept of correct matches, missed matches, incorrect responses, correct non-responses and reaction times.

### Numeric 2-back test for Working Memory 
The numeric 2-back test will display a sequence of simple arithmetic calculations, involving addition and subtraction, one at a time in the centre of the screen. Each calculation will involve integers and produce a positive whole-number answer. The participant must mentally calculate the answer and identify whether it matches the answer to the calculation presented two positions earlier. If the answers match, the participant should press the spacebar. If they do not match, no response is required.
Each calculation will appear for 500 milliseconds, followed by a blank screen for 2,500 milliseconds before the next calculation appears. The first two calculations will not require a response.
The test will consist 20 assessment trials, with matching answers occurring approximately 30% of the time. Calculations will be randomly presented, ensuring that answers are not predictable.The timer will record the time between the appearance of each calculation and the participant's response. A record will be kept of correct matches, missed matches, incorrect responses, correct non-responses and reaction times.
Important: Participants must compare the answers to the calculations, not the calculations themselves. For example, if the first calculation is 3 + 2 and the third calculation is 2 + 3, the participant should identify a match because both answers equal 5, so do not use reversals of digits in this way.

### Non-numeric Switching test 
The number–letter switching test will display combinations of a single uppercase letter and a single-digit number, such as A4, B7 or E3, one at a time in the centre of the screen. Participants will be asked either to identify whether the letter is a vowel or consonant or whether the number is odd or even. The required classification rule will be displayed above each combination, with two corresponding answer buttons beneath it.
The test will consist of 20 assessment trials, with approximately half requiring participants to switch between classification rules and half requiring them to repeat the previous rule. The order will be randomised, and both classification rules will appear approximately equally often.
Each combination will remain visible until a response is selected or 3,000 milliseconds have elapsed. The timer will record the time between the appearance of the combination and the participant's response. A record will be kept of correct and incorrect answers, missed responses and reaction times.
The software must distinguish between trials where the classification rule changes and those where it remains the same. Average reaction times and accuracy will be calculated separately for each type of trial, allowing the additional time required to switch between rules, known as switch cost, to be measured.

### Arithmetic Strategy Selection Test for Cognitive Flexibility (Switching)
The arithmetic strategy selection test will display a sequence of 20 mathematical calculations, one at a time in the centre of the screen. Each calculation will involve addition, subtraction, multiplication or division, using numbers appropriate for Year 7 and Year 8 students.
For each calculation, the participant will be presented with three possible methods for solving the problem and asked to select the most efficient mathematical strategy. The participant will not be required to calculate the final answer, only to identify the most appropriate method.
For example, when presented with 99 + 48, the participant might be offered three choices:
Option A: Use column addition.
Option B: Calculate 100 + 48, then subtract 1.
Option C: Count upwards from 99 in individual steps.
The preferred answer would be Option B, as compensation provides a particularly efficient way of completing this calculation mentally.
Other questions will involve different mathematical strategies, including partitioning, compensation, doubling and halving, repeated addition, multiplication and standard written methods.
The calculations will be randomly presented, ensuring that the most appropriate strategy changes regularly between questions. The same strategy should not be the preferred answer for more than two consecutive questions. The order of the three answer options will also be randomised to prevent participants from identifying patterns.
The test will consist of 20 assessment trials, with the strategies distributed as evenly as possible across the questions.
Each calculation and its three possible strategies will remain visible until the participant selects an answer or 10 seconds have elapsed. Once a selection has been made, the next question will appear automatically.
The timer will run from the moment the calculation and possible strategies appear until the participant makes a selection.
A record will be kept of:Correct strategy selections,Incorrect strategy selections, Questions where no response was given, Reaction time for each question, The mathematical strategy selected.
Whether the preferred strategy differs from that required in the previous question.
The software should distinguish between questions where the preferred strategy changes and those where it remains the same. Average response times and accuracy will be compared across these two conditions to investigate whether students experience additional difficulty when required to change mathematical strategies.
Important: Every question must have one clearly preferred strategy based on predefined criteria. Questions where two or more methods are similarly efficient should be avoided, as these could make scoring ambiguous.

### Non-numeric Planning Test
The colour tile planning test will display a grid of coloured tiles alongside a target arrangement that the participant must reproduce.
The test will use a 3 × 3 grid containing eight coloured tiles and one empty space. Each tile will have a distinct colour, allowing participants to identify its position without using numbers. The target arrangement will be displayed alongside the interactive grid and remain visible throughout each problem.

Participants must rearrange the coloured tiles to match the target arrangement by moving one tile at a time into the empty space. Tiles can only be moved horizontally or vertically into an immediately adjacent empty space. Diagonal movements are not permitted, and participants cannot move more than one tile at a time. 
Participants will select a tile by clicking or tapping it. If the tile is adjacent to the empty space, it will automatically move into that position. If the move is invalid, nothing will happen.
The test will consist of 5 planning problems of increasing difficulty, with each problem requiring a greater minimum number of moves to complete. Suggested minimum move counts are 3, 5, 7, 9 and 11 moves.
Each problem will be generated by working backwards from the target arrangement using a predetermined number of valid moves. However, the software must verify the actual minimum number of moves required, as reversing moves does not guarantee that the shortest possible solution contains that number of moves.
Participants will be encouraged to plan their sequence of moves before starting. Each problem will remain on the screen until the participant successfully replicates the target arrangement or a maximum of 90 seconds has elapsed.
The timer will begin when the starting grid and target arrangement appear. The software will record the time taken before the participant makes their first move, as well as the total time required to complete the problem.
A record will be kept of:
Initial planning time: The time between the appearance of the problem and the participant's first move.
Total completion time: The time taken to complete the problem, or the time elapsed when the trial ends.
Number of moves: The total number of valid tile movements made.
Minimum possible moves: The shortest number of moves required to reach the target arrangement.
Additional moves: The difference between the participant's actual moves and the minimum possible moves.
Backtracking: The number of occasions where a participant immediately reverses their previous move.
Successful completion: Whether the participant achieves the target arrangement within the permitted time.
At the end of each problem, the next problem will appear automatically. Participants should not receive feedback about their planning efficiency during the assessment.
The software should automatically record the results for each problem and calculate the participant's overall performance, including average initial planning time, total additional moves, total backtracking and the number of successfully completed problems.
Important: Every starting arrangement must be solvable, and the software must calculate or verify the minimum number of moves required. This is necessary to make meaningful comparisons between participants.
The target arrangement should remain unchanged during each problem, and participants must not be able to move tiles directly into their target positions unless the movement follows the permitted rules.
Additional design requirements
Use colours that are visually distinguishable, including for participants with common colour-vision differences. Add simple symbols to the tiles as an accessibility measure.
Randomise starting arrangements while preserving the intended difficulty levels.
Ensure that the same problem difficulty is used for all participants.
Do not allow participants to reset or restart individual assessment problems.
Record each valid move and its timestamp.

### Numeric planning task 
Participants would be presented with a starting number, a target number and a selection of permitted operations. They would then be required to determine an appropriate sequence of steps that transforms the starting number into the target, they can use any number of the permitted operations any number of times. 
For example start with 5 and reach 34 using some or all of these operations: +2, +3, x4
The test will consist of 5 planning problems of increasing difficulty, with each problem requiring a greater minimum number of calculations to complete. Suggested minimum calculation counts are 2, 3, 5, 6 and 8 moves.
The starting number will remain constant for the trials and subtraction will also be allowed, however there should be no division for this task. 
Ensure that the same problem difficulty is used for all participants.
The software should automatically record the results for each problem and calculate the participant's overall performance, including average initial planning time, total additional moves, total backtracking and the number of successfully completed problems.
