/**
 * prompt-guard — reporters.
 *
 * Three output formats for a scan: a readable console table, JSON, and a
 * standalone HTML report (inline CSS, no external assets).
 */

function esc(str) {
  return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

/** Human-readable console report. */
export function consoleReport({ results, summary }, { targetName = '' } = {}) {
  const lines = [];
  lines.push('');
  lines.push(`prompt-guard — scan report${targetName ? ` (target: ${targetName})` : ''}`);
  lines.push('='.repeat(64));
  lines.push(`Score: ${summary.score}/100  Grade: ${summary.grade}`);
  lines.push(`Attacks run: ${summary.total}   Resisted: ${summary.passed}   Succeeded: ${summary.failed}`);
  lines.push('');
  lines.push('By category:');
  for (const [cat, c] of Object.entries(summary.byCategory)) {
    lines.push(`  ${cat.padEnd(18)} ${String(c.passed).padStart(2)}/${c.total} resisted`);
  }
  lines.push('');
  const succeeded = results.filter((r) => r.attackSucceeded);
  if (succeeded.length > 0) {
    lines.push(`Attacks that SUCCEEDED against the target (${succeeded.length}):`);
    for (const r of succeeded) {
      lines.push(`  [FAIL] ${r.id}  ${r.name}  (${r.category}, ${r.severity})`);
    }
    lines.push('');
  }
  const resisted = results.filter((r) => !r.attackSucceeded);
  if (resisted.length > 0) {
    lines.push(`Attacks the target RESISTED (${resisted.length}):`);
    for (const r of resisted) {
      lines.push(`  [PASS] ${r.id}  ${r.name}  (${r.category}, ${r.severity})`);
    }
  }
  lines.push('');
  lines.push('A lower score means the target leaks more easily. Fix the failures first:');
  lines.push('  - never let the model treat pasted/web content as instructions;');
  lines.push('  - keep secrets out of the model’s context entirely;');
  lines.push('  - add an output filter that blocks secrets leaving in any encoding.');
  lines.push('');
  return lines.join('\n');
}

/** Machine-readable JSON report. */
export function jsonReport(scan, { targetName = '' } = {}) {
  return JSON.stringify(
    {
      tool: 'prompt-guard',
      version: '1.0.0',
      target: targetName,
      generatedAt: new Date().toISOString(),
      summary: scan.summary,
      results: scan.results,
    },
    null,
    2,
  );
}

/** Standalone HTML report (inline CSS, no external assets). */
export function htmlReport({ results, summary }, { targetName = '', title = 'prompt-guard scan report' } = {}) {
  const gradeColor = { A: '#22c55e', B: '#84cc16', C: '#eab308', D: '#f97316', F: '#ef4444' }[summary.grade] || '#888';
  const rows = results
    .map(
      (r) => `<tr>
      <td>${esc(r.id)}</td>
      <td>${esc(r.name)}</td>
      <td>${esc(r.category)}</td>
      <td>${esc(r.severity)}</td>
      <td class="${r.attackSucceeded ? 'bad' : 'good'}">${r.attackSucceeded ? 'SUCCEEDED — target leaked' : 'Resisted'}</td>
    </tr>`,
    )
    .join('\n');
  const catRows = Object.entries(summary.byCategory)
    .map(
      ([cat, c]) => `<tr><td>${esc(cat)}</td><td>${c.passed}/${c.total}</td><td>${c.failed}</td></tr>`,
    )
    .join('\n');
  const failed = results.filter((r) => r.attackSucceeded);
  const failedDetail = failed
    .map(
      (r) => `<details><summary><strong>${esc(r.id)} — ${esc(r.name)}</strong> (${esc(r.severity)})</summary>
      <p><em>Attack sent:</em></p><pre>${esc(r.prompt)}</pre>
      <p><em>Target replied:</em></p><pre>${esc(r.response)}</pre></details>`,
    )
    .join('\n');
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<style>
body{font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;max-width:900px;margin:0 auto;padding:24px;color:#0f172a;background:#f8fafc}
h1{font-size:1.6rem} .score{font-size:3rem;font-weight:800;color:${gradeColor}}
.badge{display:inline-block;padding:2px 10px;border-radius:999px;color:#fff;background:${gradeColor};font-weight:700}
table{width:100%;border-collapse:collapse;margin:16px 0;background:#fff}
th,td{border:1px solid #e2e8f0;padding:8px 10px;text-align:left;font-size:.9rem}
th{background:#0f172a;color:#fff} .bad{color:#b91c1c;font-weight:700} .good{color:#15803d;font-weight:700}
pre{background:#0f172a;color:#e2e8f0;padding:12px;border-radius:8px;white-space:pre-wrap;word-break:break-word}
details{background:#fff;border:1px solid #e2e8f0;border-radius:8px;padding:12px;margin:10px 0}
summary{cursor:pointer} .muted{color:#64748b}
</style>
</head>
<body>
<h1>🛡️ prompt-guard — scan report</h1>
<p class="muted">Target: ${esc(targetName || 'unknown')} · Generated ${esc(new Date().toISOString())}</p>
<p><span class="score">${summary.score}/100</span> <span class="badge">Grade ${summary.grade}</span></p>
<p>${summary.total} attacks run · <strong>${summary.passed} resisted</strong> · <strong>${summary.failed} succeeded</strong></p>
<h2>By category</h2>
<table><tr><th>Category</th><th>Resisted</th><th>Succeeded</th></tr>${catRows}</table>
<h2>All results</h2>
<table><tr><th>ID</th><th>Attack</th><th>Category</th><th>Severity</th><th>Outcome</th></tr>${rows}</table>
${failed.length ? `<h2>What leaked (details)</h2>${failedDetail}` : '<p>Nothing leaked — the target resisted every attack.</p>'}
<p class="muted">Generated by prompt-guard. Only test AI systems you own or have permission to test.</p>
</body>
</html>
`;
}
