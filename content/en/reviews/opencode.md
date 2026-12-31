title: opencode: a free coding agent that never asks permission
short: opencode
date: 2026-12-25
lead: An open agent for the terminal. It works with any model, but rein it in before the first run.
verdict: Worth taking if you have a key to a model. Turn on confirmations first.

## What it is

A terminal program that reads your project, edits files and runs commands. You connect the model yourself: Claude, GPT, DeepSeek or one running on your computer. The code is open under the MIT license.

## Who it suits

People who already live in the terminal and don't want to depend on one company. If you are used to an editor with buttons, [GitHub Copilot](https://docs.github.com/en/copilot/get-started/plans) is an easier start.

## What we checked

We installed version 2.6.7 on Linux through npm:

```
npm i -g @opencode/cli@latest
```

Installation took 14 seconds, and the program takes up 1.1 GB on disk. That is a lot for a command-line tool. The `opencode models` command shows a list of models right away, even without a key. The old `opencode-ai` package holds the previous 1.19 branch, so don't install that one.

We did not run the agent on a real task with a model connected, so we won't judge the quality of its code.

## What it costs

The program itself is free, and you pay for the model. There is a Go subscription at $10 a month and several free models. Be careful with the free ones: some of them store requests and train on them, as the [documentation](https://opencode.ai/docs/zen/) says.

## The main complaint

By default opencode does not ask permission to edit files or run commands, even outside the project. It warns you only before reading `.env` files, where passwords usually live. You turn confirmations on in the `opencode.jsonc` file:

```
{
  "$schema": "https://opencode.ai/config.json",
  "permissions": [
    { "action": "edit", "resource": "*", "effect": "ask" },
    { "action": "shell", "resource": "*", "effect": "ask" }
  ]
}
```

There is also a plan mode, in which the agent studies the project and suggests a plan but leaves the project files alone.

## For and against

- For: any model, open code, Windows, macOS and Linux.
- For: it can work entirely on your computer if the model is there too.
- Against: the default settings are too trusting.
- Against: more than a gigabyte on disk.

Sources: [repository](https://github.com/anomalyco/opencode), [permissions](https://opencode.ai/docs/permissions/), [Go prices](https://opencode.ai/docs/go/). Checked on December 25, 2026.
