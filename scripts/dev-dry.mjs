#!/usr/bin/env node
/**
 * Launches `next dev` with dry-run mode enabled and a placeholder session
 * secret, so the tool runs with zero real credentials. Cross-platform.
 */
import { spawn } from "node:child_process";

const env = {
  ...process.env,
  DRY_RUN: "true",
  SESSION_SECRET:
    process.env.SESSION_SECRET ??
    "dry-run-placeholder-secret-not-for-production-use-only-local-dev-32",
};

const port = process.env.PORT ?? "3000";

console.log("\n╭─────────────────────────────────────────────────────────╮");
console.log("│  🧪  Prospecting Tool — DRY RUN                          │");
console.log("│                                                         │");
console.log("│  • ZoomInfo:  mocked (4 sample companies)               │");
console.log("│  • Outlook:   mocked (emails printed to this console)   │");
console.log(
  `│  • Claude:    ${
    process.env.ANTHROPIC_API_KEY ? "live (ANTHROPIC_API_KEY set)        " : "mocked (set ANTHROPIC_API_KEY for real)"
  }   │`,
);
console.log("│                                                         │");
console.log(`│  Open  →  http://localhost:${port}                          │`);
console.log("╰─────────────────────────────────────────────────────────╯\n");

const child = spawn("npx", ["next", "dev", "-p", port], {
  env,
  stdio: "inherit",
  shell: true,
});

child.on("exit", (code) => process.exit(code ?? 0));
