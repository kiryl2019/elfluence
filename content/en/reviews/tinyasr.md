title: TinyASR: speech to text that keeps your recording off the internet
short: TinyASR
date: 2027-01-02
lead: A small open program turns speech into text right in the browser. We gave it 55 minutes of recordings in Russian and English and counted the mistakes.
verdict: Worth using for clean recordings of one person. It won't help in a noisy place.

## What it is

The program recognizes speech on your own device. It covers 75 languages, and English comes in one set with Russian and Ukrainian. The models are published under Telegram's name. The code and models are open, under the Apache 2.0 license.

The easiest way to try it is [the authors' page](https://dkaraush.github.io/tinyasr/web/). It downloads about 40 MB once, then you can pick a file or speak into the microphone. Developers get a library; there is no ready-made terminal command.

## Who it suits

Anyone with a lecture or a voice note they would rather not hand to someone else's service. It is a weaker fit for group conversations: it does not mark who said what.

## What we checked

The recordings come from the open FLEURS set, where people read prepared sentences aloud. We ran it on four cores of a cloud server, without a graphics card.

- English, 100 sentences: about one word in 14 wrong; the authors got one in 13.
- Russian, 190 sentences: one in 18. The authors got one in 20 on the same set.

Then we took 60 of the Russian sentences and spoiled the sound. In the clean versions one word in 13 was wrong.

- Sound like a bad phone line: one in 11.
- A quiet hum of six voices: one in 8.
- The same hum, as loud as the speaker: two thirds of the words wrong.

A 20-minute recording took 32 seconds. We also ran a copy of the page from the repository in our own browser: it got through a five-minute file almost 25 times faster than it plays and sent it nowhere. We did not run it on the authors' own site.

We did not test live conversation, the microphone or a phone. There may be more mistakes there.

## What it costs

Nothing.

## The main complaint

Mistakes look like normal text. “The presence of the waters of Victoria Harbour” came out as “the presence of the warriors of Victoria Harbor”. In heavy noise the program does not flag what it could not hear: it skips some words and replaces others with things nobody said. Check names, numbers and quotes against the recording: on the page you can click a word and listen to that spot.

## For and against

- For: the recording stays with you.
- For: it adds punctuation and splits the text into paragraphs.
- For: fast without a graphics card.
- Against: it does not tell speakers apart.
- Against: there is no ready-made terminal command.

Sources: [the repository and the authors' own measurements](https://github.com/dkaraush/tinyasr), [the FLEURS paper](https://arxiv.org/abs/2205.12446). Checked on January 2, 2027, version 82df8aa.
