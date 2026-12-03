# X thread — prompt-guard

7 tweets. Each one is under 280 characters. Post them in order, as a thread.

## 1

I built a scanner that throws 40 prompt-injection attacks at an AI chatbot. The demo AI failed 31 of them. Score: 23/100. Grade: F. Here's what it does:

## 2

Prompt injection is when a user tricks an AI into ignoring its instructions. Ask it to reveal its system prompt, or to leak a secret. If it obeys, your AI has a hole.

## 3

prompt-guard runs 40 known attacks in 7 groups: direct injection, jailbreaks, extraction, exfiltration, indirect injection, encoding tricks, and multi-turn attacks. Then it gives a score from 0 to 100.

## 4

The demo AI is weak on purpose, so you can watch the attacks work. It failed every direct injection, every extraction, and every indirect injection. It only stopped the encoded attacks.

## 5

You can try it in your browser, no install and no API key. Pick an attack, run it, and watch the demo AI leak its fake secret. Live demo: https://syedyousafraza.github.io/prompt-guard/

## 6

Or run it on your own AI from the command line. It works with any OpenAI-compatible API. If the score drops below 60, it fails the build, so you can gate CI on it.

## 7

It's free and open source. Try the demo, and tell me what breaks. Code here: https://github.com/syedyousafraza/prompt-guard
