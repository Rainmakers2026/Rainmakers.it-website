#!/usr/bin/env node
// Claude Code PreToolUse hook (.claude/settings.json, matcher "Bash|PowerShell").
// Reads the tool call JSON on stdin; exit 2 + reason on stderr blocks the call, exit 0 lets it through.
// Blocks direct Production operations with the Vercel CLI (deploy --prod, promote, rollback, redeploy, alias on
// rainmakers.it) unless the segment invokes scripts/release/deploy-production.mjs / promote-production.mjs.
import { decideCommand } from '../lib/release-gate.mjs';

let raw = '';
process.stdin.setEncoding('utf8');
process.stdin.on('data', (d) => (raw += d));
process.stdin.on('end', () => {
  let command;
  try {
    const input = JSON.parse(raw);
    command = input?.tool_input?.command;
    if (typeof command !== 'string') process.exit(0); // not a shell call
  } catch {
    command = raw; // unreadable input: decide on the raw text (fail closed)
  }
  const d = decideCommand(command);
  if (d.block) {
    process.stderr.write(`${d.reason}\n`);
    process.exit(2);
  }
  process.exit(0);
});
