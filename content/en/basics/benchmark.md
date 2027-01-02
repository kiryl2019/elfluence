title: What a benchmark is
short: Benchmark
date: 2027-01-02
lead: An exam for models. Everyone gets the same tasks, then the scores are compared.

One of the best known, MMLU, is a set of multiple-choice questions on 57 subjects, from school maths to law. Others check whether a model can fix a bug in a real program. When a company says its model is now the best, it usually means scores like these.

Exams like this can have two problems. First, the exam itself contains mistakes. Researchers rechecked part of MMLU and estimated that about 6.5% of its questions contain errors. Second, the tasks are often on the internet and end up in training text, so a model may have seen the answer beforehand. In February 2026 OpenAI said it had stopped publishing results on SWE-bench Verified, a popular bug-fixing test, for both reasons.

So a gap of a couple of points means little. Look at who ran the test, the company itself or someone outside, and whether the tasks resemble yours. The most useful check is to give two models five tasks of your own and compare the answers.

Sources: [the MMLU paper](https://arxiv.org/abs/2009.03300), [the MMLU recheck](https://arxiv.org/abs/2406.04127), [OpenAI's explanation](https://openai.com/index/why-we-no-longer-evaluate-swe-bench-verified/).
