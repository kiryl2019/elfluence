title: One task, fourteen models: from $1.65 to $160
short: What a task costs
date: 2026-12-25
lead: We priced the same month of work with five companies. The gap is almost a hundredfold.

Take a small service that reads customer emails and drafts replies. In a month it sends the model 10 million tokens and gets 2 million back. That is several thousand emails, and the exact number depends on their length.

## What it costs

- GPT-6.3 Astra: $160
- Claude Opus 5.6 and Gemini Carbon: $80 each
- Claude Sonnet 5.6 and GPT-6.2 Sol: $40 each
- Gemini Helium: $30
- DeepSeek V4.1 Flash at peak hours: $5.40
- GPT-6 Luna: $2
- Mistral 5 Nano: $1.65

You can put in your own numbers in the [calculator](/models/#calc), which also links to the price lists.

## Why the bill is bigger than it looks

With every company the answer costs more than the question, most often five times more. In our example answers make up a sixth of the tokens, yet with Claude, GPT and Gemini Helium they account for half the bill. So asking for shorter answers saves more than trimming the request itself.

Repeats are cheaper. If every request starts with the same instructions, they can be read from a cache. With GPT-6.3 Astra that is $0.40 per million instead of $8.

DeepSeek's price depends on the time of day. On weekdays from 01:00 to 04:00 and from 06:00 to 10:00 UTC everything costs twice as much. Large batch jobs are better started outside those hours.

## What to choose

Start with a cheap model and test it on twenty of your own emails. If you have to rewrite the drafts, take the next one up in price. A $160 flagship makes sense where a mistake costs more than that: in complex code, contracts and long documents.

You can send the emails the cheap model stumbles on to an expensive one and leave the rest as they are. There are usually few of them, and the bill hardly grows.

Prices were taken from the companies' websites on December 25, 2026.
