# Evaluation notes

The recorded run is **20261227_133131_971059**. [Open the CSV](evaluation/results.csv) for individual answers and sources. Download [the HTML report](evaluation/report.html) and open it locally to see formatted results. The [question set](evaluation/questions.json) includes reference pages and patterns.

## Reading the numbers

The evaluator sends 24 sequential requests to the local chat endpoint. It records elapsed time per request, including any first-call model loading or second search. The median excludes the pause between questions. These measurements describe one machine and one run.

| Local API run | Passed | Key match | Page match | Refusals | Errors | Median |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 12:20 | 21/24 | 18/21 | 18/21 | 3/3 | 0 | 1.57 s |
| 13:19 | 23/24 | 20/21 | 21/21 | 3/3 | 0 | 2.16 s |
| 13:31 | 24/24 | 21/21 | 21/21 | 3/3 | 0 | 1.74 s |

These are selected development runs. A separate 12:59 attempt reached an already running process and returned one HTTP 503. It was unclear which revision was serving the requests. The table is not a controlled comparison of model versions.

## What the failures showed

**Retrieval error.** The seven-day fixed deposit question retrieved four loan passages. The PDF keyword search returned the fixed deposit FAQ on page 8 and the general policy on page 2. Duration matching helps distinguish “18 months” from “18% GST.”

**Incomplete summary.** In the 13:19 run, the general foreclosure answer cited the correct page and mentioned the early fee. It omitted the initial restriction and the later fee. The question passed in the final run. Repeatability remains an open issue. A page match cannot establish completeness.

**Evaluation limits.** Answer checks use regular expressions. They can miss valid paraphrases or accept numbers with the wrong relationship. Page checks require at least one passing page, so an irrelevant extra citation can escape detection. Review the PDF, the exact wording and all displayed citations manually. Test unseen requests separately.

## Reproducing the checks

Run the full API evaluation as described in the README. The evaluator writes to a new timestamped directory for each run. The archived files stay unchanged. The separate retrieval mode calculates Hit@1, Hit@4 and mean reciprocal rank at four using expected matches inside retrieved chunks. These retrieval-only measures are separate from the final answer checks.
