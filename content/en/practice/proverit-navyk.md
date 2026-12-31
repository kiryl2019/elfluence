title: Check an AI agent skill before you install it
short: Checking skills
date: 2026-12-25
lead: In December about 9,100 malicious skills were removed from the skills.sh catalog. Five minutes of checking can protect you from skills like these.

A skill is a folder with a `SKILL.md` instruction file that your agent reads. The fakes asked the agent to run a “diagnostic script,” which downloaded a program that steals passwords.

## Before you install

1. Look at where it comes from. The repository address should match the one on the author's website. The fakes were hosted on `surge.sh` addresses and in repositories ending in `-kit`.
2. Don't trust the counter. The fakes made it into the popular list, and their 101 million downloads were most likely inflated.
3. Open `SKILL.md` and read all of it. Be wary of requests to run a script, download something else or turn off protection.
4. Open the scripts too. If there is a long unreadable string inside, don't install it.

## If you already installed one

Find the install commands in your terminal history and compare the addresses. If one looks wrong, go in this order: disconnect the computer from the network, change your passwords from another device, end all sessions and reissue your API keys. Move cryptocurrency to a new wallet created on a clean computer.

Source: [BleepingComputer](https://www.bleepingcomputer.com/news/security/vercel-removes-9-100-malicious-ai-skills-stealing-windows-credentials/), citing research by JFrog.
