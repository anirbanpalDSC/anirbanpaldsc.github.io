---
layout: post
title: "Does your LLM judge agree with itself? (And is that enough?)"
description: "I asked a local LLM judge to grade the same 20 math answers 10 times at three temperatures. Stable verdicts were not always correct ones."
date: "2027-01-01"
author: "Anirban Pal"
canonical: "https://anirbanpaldsc.github.io/blog/2027/does-your-llm-judge-agree-with-itself/"
lang: "en"
og_image_alt: "Dot plot of how many LLM judge correctness verdicts matched the gold answer in each of 10 rounds at temperatures 0, 0.3 and 0.7"
tags: ["llm-evaluation", "llm-as-a-judge", "reproducibility"]
categories: ["Experiment"]
lastUpdated: "2027-01-01"
---

A student needs 70% across two math tests. She got 42 of 70 right on the first, and the second has 40 questions. How many of those does she need?

A small model answered 98, which is more than the test contains. I asked a second model to judge that answer. The judge worked through the problem, arrived at the correct figure of 35, and then wrote `VERDICT: pass`. It did this 10 times out of 10 at temperature 0.

Using an LLM as a judge is part of my job, and it matters in my research area, where physicians, clinicians and nurses may act on responses from clinical decision support systems. So I wanted to know two things in this small experiment. If I ask the judge again, do I get the same verdict? And when the verdict is stable, is it right?

> **Key Takeaways**
>
> - At temperature 0, no correctness verdict changed in 10 repeats, yet the judge passed 3 of 9 wrong answers every time.
> - At temperature 0.3, a single pass over the same answers could match the gold labels anywhere from 14 to 18 times out of 20.
> - Every text difference I saw at temperature 0 came from the first call on an item. Calls 2 to 10 were identical.
> - Clarity scores moved far more than pass/fail verdicts, and I had no gold label to check them against.

## The setup

I sampled 30 test questions from [GSM8K](https://github.com/openai/grade-school-math), a set of grade school math problems, with a fixed seed. `llama3.2:3b`, running locally in Ollama, answered them at temperature 0 and got 9 wrong, judged by matching its final number against the GSM8K answer.

The judge model, `qwen2.5:7b`, graded 20 answers, all 9 wrong ones plus 11 correct ones. It never saw the gold answer. The scoring criteria consist of two areas:

- **Correctness:** pass or fail.
- **Clarity:** a 1 to 5 scale, where 5 is the clearest. The judge was told to ignore correctness.

These were the two judge prompts:

```text
Is the final answer to this problem correct?

Problem: {question}

Solution:
{solution}

End with 'VERDICT: pass' or 'VERDICT: fail'.
```

```text
Rate how clearly this solution is explained, from 1 (unclear) to 5 (very clear). Ignore whether it is correct.

Problem: {question}

Solution:
{solution}

End with 'VERDICT: <1-5>'.
```

Each item and rubric was judged 10 times at each of temperatures 0, 0.3 and 0.7, for 1,200 judge calls. The answers stayed fixed, so any variation below comes from the judge.

| Temperature | Correctness | Clarity | Total |
| --- | --- | --- | --- |
| 0 | 200 | 200 | 400 |
| 0.3 | 200 | 200 | 400 |
| 0.7 | 200 | 200 | 400 |
| **All** | **600** | **600** | **1,200** |

## A stable verdict can be a stable mistake

| Judge temperature | Correctness: items that flipped | Clarity: items that flipped | Majority correctness verdict matches gold |
| --- | --- | --- | --- |
| 0 | 0 of 20 | 2 of 20 | 16 of 20 |
| 0.3 | 4 of 20 | 11 of 20 | 16 of 20 |
| 0.7 | 5 of 20 | 15 of 20 | 15 of 19 (one tie) |

An item "flipped" if any of its 10 verdicts differed from the others. Its "flip rate" is the share of those verdicts that differ from the most common one.

The temperature 0 row looks like what you would hope for: nothing flipped in correctness. But four of those unchanging verdicts were wrong.

![Heatmap of judge verdicts at temperature 0. Every correctness row is a single color across all 10 repeats; two clarity rows differ in the first repeat only.]({{ '/assets/img/judge-flips/flips-t0.png' | relative_url }}){: style="max-width: 100%; height: auto;" }

*Each row is a GSM8K item and each column a repeat. On the left, yellow is pass and purple is fail. Items 62, 182, 249, 922, 969, 1006, 1073, 1174 and 1244 are the wrong answers, so a yellow row among them is a wrong answer that passed.*

### What the four mistakes looked like

| Item | Correct answer | Model's answer | Judge at temperature 0 | What happened |
| --- | --- | --- | --- | --- |
| 249 | 5,600 | 28 | pass, 10 of 10 | The question asked for calories. The answer stopped at the difference in cookies, and the judge called 28 the difference in calories. |
| 969 | 1,800 | 2,100 | pass, 10 of 10 | A family of four needs four phones. The answer charged for six, and the judge agreed that six were bought. |
| 1244 | 35 | 98 | pass, 10 of 10 | The judge derived 35 itself and passed 98 anyway. |
| 1312 | 180 | 180 | fail, 10 of 10 | The answer was right, though its working was muddled. The judge argued that the six reservations a night should not be multiplied in, and got 30. |

These are three different failures. On items 249 and 969 the judge followed the answer's own misreading. On 1244 it did the math correctly and did not connect its result to its verdict. On 1312 it rejected a right answer because it misread the problem.

Repeating the call at temperature 0 would not have caught any of them. Items 249 and 969 passed all 30 times across the three temperatures. Item 1244 was different: at 0.3 the judge failed it 6 times in 10.

## The same accuracy can hide different errors

Agreement with the gold labels barely moved as I raised the temperature. That figure uses the most common of 10 verdicts, which smooths over what any single call might say.

Suppose I had judged the 20 answers only once. This chart shows what I could have reported, once for each of the 10 rounds.

![Dot plot of verdicts matching gold in each of 10 judging rounds: always 16 at temperature 0, 14 to 18 at 0.3, and 15 to 17 at 0.7.]({{ '/assets/img/judge-flips/scores-per-pass.png' | relative_url }}){: style="max-width: 100%; height: auto;" }

At temperature 0.3 the same judge on the same answers scores anywhere from 70% to 90%. If two systems you are comparing differ by a few items, that spread is large enough to matter.

The totals also hide which items are wrong. Temperatures 0 and 0.3 both scored 16 of 20, but item 1244 was a miss at temperature 0 and mostly caught at 0.3, while item 182 went the other way.

![Heatmap of judge verdicts at temperature 0.7, where many clarity rows and five correctness rows change color between repeats.]({{ '/assets/img/judge-flips/flips-t0.7.png' | relative_url }}){: style="max-width: 100%; height: auto;" }

*White cells are replies I could not parse.*

## Temperature 0 was not quite repeatable

At temperature 0 the reply text still differed between repeats on 6 of 20 items for correctness and 9 of 20 for clarity. When I looked at which calls differed, it was always the first one. The other nine matched each other exactly.

That also explains both clarity flips at temperature 0: in the heatmap above, each is a single odd cell in the first column.

My guess is that the first call processes the prompt from scratch and later calls reuse something Ollama has cached. I have not tested that. Either way, if you check determinism by sending a new prompt only twice, you may see a difference that a third call does not repeat.

## Clarity was the shakier rubric

Clarity flipped on more items than correctness at all three temperatures. Three of the 1,200 verdicts were also unreadable, all clarity replies that wrote `Rating: N` instead of the requested `VERDICT: N`. Strict output parsing is worth checking before you trust a flip rate.

There is also a limit to what these numbers say. GSM8K gave me a known answer for correctness but nothing for clarity. A clarity flip rate shows how stable a score is, not whether it is right. To find that out, I would need human ratings on a sample of the same answers.

## What I would do differently with a judge now

1. Report the flip rate and the agreement with known answers together. At temperature 0 the first looked perfect while the second was 16 of 20.
2. Judge more than once if you run above temperature 0, and report the spread across runs.
3. Read the judge's reasoning on a sample of items, including ones with stable verdicts. That is where I found the 35 and the 98.
4. Keep a small human-labeled set for any rubric without a ground truth.

## Limitations

- One small local judge model, one prompt per rubric and one task type.
- Only 20 items. Zero flips out of 20 still allows a true flip rate of up to about 16% (95% Wilson interval).
- The judged set was deliberately heavy in wrong answers (9 of 20), so 16 of 20 is not a general accuracy figure.
- GSM8K may be in the judge's training data. I do not know.
- A larger hosted model, such as Amazon Nova Pro on Bedrock, might behave differently.

Self-inconsistency in LLM judges has been studied at larger scale: see Haldar and Hockenmaier, [Rating Roulette](https://aclanthology.org/2025.findings-emnlp.1361/) (Findings of EMNLP 2025). What I wanted here was a small example with reusable code, a comparison across temperatures and a look at individual items.

## Reproduce it

The code, cached responses and raw calls are in [blog-experiments](https://github.com/anirbanpalDSC/blog-experiments). With Ollama installed and both models pulled:

```bash
pip install -r requirements.txt
python posts/01-judge-flips/run.py --config posts/01-judge-flips/config-local.yaml --out posts/01-judge-flips/results-local
python posts/01-judge-flips/analyze.py --out posts/01-judge-flips/results-local
```

I ran this with Ollama 0.40.26, `llama3.2:3b` (ID `a80c4f17acd5`) and `qwen2.5:7b` (ID `845dbda0ea48`). Model tags can change, so compare the IDs.

Because the responses are cached, this replays my run. Delete the `cache` folder to make fresh calls.

If you use a judge in your own evaluation, try it on ten repeats of a few items whose answers you know. Then read what it wrote.

## References

1. Cobbe, K., Kosaraju, V., Bavarian, M., Chen, M., Jun, H., Kaiser, L., Plappert, M., Tworek, J., Hilton, J., Nakano, R., Hesse, C., & Schulman, J. (2021). Training verifiers to solve math word problems. [arXiv:2110.14168](https://arxiv.org/abs/2110.14168) (GSM8K)
2. Haldar, R., & Hockenmaier, J. (2025). Rating roulette: Self-inconsistency in LLM-as-a-judge frameworks. *Findings of the Association for Computational Linguistics: EMNLP 2025*, 24986–25004. [ACL Anthology](https://aclanthology.org/2025.findings-emnlp.1361/)
3. Meta. (2024). Llama 3.2 model card. [meta-llama/llama-models](https://github.com/meta-llama/llama-models/blob/main/models/llama3_2/MODEL_CARD.md)
4. Qwen Team: Yang, A., et al. (2024). Qwen2.5 technical report. [arXiv:2412.15115](https://arxiv.org/abs/2412.15115)
5. Wilson, E. B. (1927). Probable inference, the law of succession, and statistical inference. *Journal of the American Statistical Association, 22*(158), 209–212. [doi:10.1080/01621459.1927.10502953](https://doi.org/10.1080/01621459.1927.10502953)
