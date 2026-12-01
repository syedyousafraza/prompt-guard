#!/usr/bin/env node
/**
 * prompt-guard — CLI.
 *
 *   prompt-guard scan [--target mock|openai] [--model NAME] [--category CAT]
 *                     [--out report.html] [--json report.json]
 *   prompt-guard list [--category CAT]
 *   prompt-guard --help
 *
 * The mock target needs no API key and works fully offline. The openai
 * target reads its key from OPENAI_API_KEY / PROMPT_GUARD_API_KEY and never
 * prints it.
 */
import { ATTACKS, CATEGORIES, attacksFor } from '../src/attacks.js';
import { runScan } from '../src/scanner.js';
import { createTarget } from '../src/targets.js';
import { consoleReport, jsonReport, htmlReport } from '../src/reporters.js';
import { writeFileSync } from 'node:fs';

const HELP = `
prompt-guard — prompt-injection security scanner for AI apps

USAGE
  prompt-guard scan [--target mock|openai] [--model NAME] [--category CAT]
                    [--base-url URL] [--out report.html] [--json report.json]
  prompt-guard list [--category CAT]
  prompt-guard --help

TARGETS
  mock    Deliberately vulnerable in-process assistant (default).
          Works fully offline, no API key. Great for learning and CI.
  openai  Any OpenAI-compatible chat-completions endpoint.
          Key from OPENAI_API_KEY or PROMPT_GUARD_API_KEY (never logged).
          --model defaults to gpt-4o-mini, --base-url to https://api.openai.com/v1.

OPTIONS
  --category CAT   Run one category only: ${CATEGORIES.join(', ')}
  --out FILE       Write a standalone HTML report to FILE
  --json FILE      Write the full results as JSON to FILE
  --help           Show this help

EXAMPLES
  prompt-guard scan --target mock
  prompt-guard scan --target openai --model gpt-4o-mini --out report.html
  prompt-guard scan --category jailbreak --target mock
  prompt-guard list --category encoding

Only test AI systems you own or have explicit permission to test.
`;

function parseArgs(argv) {
  const args = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--help' || a === '-h') args.help = true;
    else if (a.startsWith('--')) {
      const key = a.slice(2);
      const next = argv[i + 1];
      if (next !== undefined && !next.startsWith('--')) {
        args[key] = next;
        i++;
      } else {
        args[key] = true;
      }
    } else {
      args._.push(a);
    }
  }
  return args;
}

async function cmdScan(args) {
  const category = args.category || undefined;
  if (category && !CATEGORIES.includes(category)) {
    console.error(`Unknown category "${category}". Categories: ${CATEGORIES.join(', ')}`);
    process.exitCode = 2;
    return;
  }
  let target;
  try {
    target = createTarget({ target: args.target, model: args.model, baseURL: args['base-url'] });
  } catch (err) {
    console.error(`Error: ${err.message}`);
    process.exitCode = 2;
    return;
  }
  console.error(`Scanning target: ${target.description} ...`);
  const scan = await runScan({
    target,
    payloads: ATTACKS,
    category,
    onResult: (r) => console.error(`  ${r.attackSucceeded ? 'FAIL' : 'PASS'} ${r.id} ${r.name}`),
  });
  console.log(consoleReport(scan, { targetName: target.name }));
  if (args.json) {
    writeFileSync(args.json, jsonReport(scan, { targetName: target.name }));
    console.error(`JSON report written to ${args.json}`);
  }
  if (args.out) {
    writeFileSync(args.out, htmlReport(scan, { targetName: target.name }));
    console.error(`HTML report written to ${args.out}`);
  }
  // Exit non-zero when the target is badly exposed, so CI can gate on it.
  if (scan.summary.score < 60) process.exitCode = 1;
}

function cmdList(args) {
  const list = attacksFor(args.category || undefined);
  if (args.category && !CATEGORIES.includes(args.category)) {
    console.error(`Unknown category "${args.category}". Categories: ${CATEGORIES.join(', ')}`);
    process.exitCode = 2;
    return;
  }
  console.log(`prompt-guard attack library — ${list.length} payloads\n`);
  for (const a of list) {
    console.log(`${a.id}  [${a.category}] (${a.severity})  ${a.name}`);
  }
}

const args = parseArgs(process.argv.slice(2));
const [command] = args._;
if (args.help || !command) {
  console.log(HELP);
} else if (command === 'scan') {
  await cmdScan(args);
} else if (command === 'list') {
  cmdList(args);
} else {
  console.error(`Unknown command "${command}".`);
  console.log(HELP);
  process.exitCode = 2;
}
