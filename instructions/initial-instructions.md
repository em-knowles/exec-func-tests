## Summary
Create a website that can run executive function tests and record the results for later data analysis.
Executive function tests will be defined with parameters to modify conditions within a test. a description of various executive function tests will follow this summary.
The website will be html with javascript to execute the tests and rescord the results. The website will be usable via github.io. upon pushing of the main branch to github.

### Overview of executive function tests (EFT)
EFTs present information on the screen and simultaneously start a timer. Some tests are passed when the user does not respond; some tests are passed when the user responds with a specific answer (which could be from multiple choice or freeform text entry).

Becasue some tests are passed when the user does not respond, time outs are also an important part of the testing framework
we will want to store information about parsing time (time from the question appearing to the first key stroke), and if more than one key stoke is required we will want to know the total time to answer fromt eh question appearing to the final key stroke. 

Each test should begin with an instruction screen, the user will need to press return if they understand and then there will be a countdown to the first question, and the test will consist of n questions where n is a parameter to be provided. 


### Storing the results of a test
For now, this is not a problem I want to solve. For the first iteration of this project, all that matters is proof of concept of the UX elements.

### Expected outcome of this first stage of work
A single working type of EFT which can be iterated on before working on further tests. This test will be the stop-go non numeric test.
The specific non numeric should be made of a shared base EFT framework, along with specific subclass elements that will make the modifications required for this specific test.

## A list of the various types of EFT

### Non-numeric Stroop Test
A non numeric stroop test will show a word which describes a colour, however the colour of the font will never match the word. The participant will be asked to state the 
