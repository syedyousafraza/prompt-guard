# Product Hunt launch copy — prompt-guard

## Product name

prompt-guard

## Tagline (56 characters)

Test your AI chatbot against 40 prompt-injection attacks

## Short description

prompt-guard is a free, open-source scanner that tests an AI chatbot against 40 known prompt-injection attacks and gives it a score from 0 to 100, with a grade from A to F.

It covers 7 kinds of attack: direct injection, jailbreaks, extraction, exfiltration, indirect injection, encoding tricks, and multi-turn attacks. You can try it in your browser with no install and no API key — the live demo lets you attack a mock AI and watch it leak its fake secret. Or run it from the command line against your own AI. It works with any OpenAI-compatible API.

The demo AI is weak on purpose, so you can see the attacks work. It scores 23 out of 100, grade F. It fails 31 of the 40 attacks, including every direct injection, every extraction, and every indirect injection.

If the score drops below 60, the tool fails the build, so you can use it as a gate in CI. It needs Node 20 or higher and has zero runtime dependencies.

Live demo: https://syedyousafraza.github.io/prompt-guard/
Code: https://github.com/syedyousafraza/prompt-guard

## First maker comment

Hi, I'm Yousaf. I built prompt-guard because AI apps are everywhere now, and most of them have never been tested against prompt injection. A user who can talk your chatbot into revealing its instructions can talk it into anything.

The demo AI is weak on purpose — it scored 23 out of 100, and 31 of the 40 attacks got through. Try the live demo and see it leak its fake secret, then run the scanner on your own AI and see how it does.

It's free and open source. I'd love to hear what breaks, and what you'd add.
