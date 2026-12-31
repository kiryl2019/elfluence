title: Run a model on your own computer in three steps
short: A model at home
date: 2026-12-25
lead: You need Ollama and up to 8 GB of disk space. After the download you don't need the internet.

1. Download Ollama from the [official website](https://ollama.com/download). There are versions for Windows, macOS and Linux.
2. Open a terminal and type the command below. The model downloads by itself.
3. Ask a question. To exit, type `/bye`.

```
ollama run gemma4:e2b
```

This is a small model from Google. It understands text and images and suits an ordinary laptop.

## If your computer is more powerful

On a graphics card with 24 GB of memory you can try Meta's Muse Glimmer 1.5, which takes up 19 GB:

```
ollama run muse-glimmer-1.5
```

## The model forgets the start of the conversation

By default Ollama remembers only 4,096 tokens, which is a few pages. You can raise that right in the chat:

```
/set parameter num_ctx 16384
```

This uses more memory.

## Where your texts go

Nowhere, if the model is downloaded. But the Ollama catalog also has cloud models, with `cloud` in their names. To avoid sending something there by accident, set the variable `OLLAMA_NO_CLOUD=1` and restart the program.

Sources: [Ollama quickstart](https://docs.ollama.com/quickstart), [FAQ](https://docs.ollama.com/faq), [Gemma 4 sizes](https://ollama.com/library/gemma4).
