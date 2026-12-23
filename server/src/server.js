import { existsSync, mkdirSync, readFileSync, statSync } from "node:fs";
import { homedir } from "node:os";
import { join, resolve } from "node:path";
import { describeActions, readActions } from "./actions.js";
import { createApp } from "./app.js";
import { askClaudeCode } from "./brain.js";
import { createHome } from "./home.js";

const { HOME_TOKEN, CLAUDE_MODEL, CLAUDE_PATH, WORK_FOLDER } = process.env;
const host = process.env.HOST || "127.0.0.1";
const port = Number(process.env.PORT || 8787);

const workFolder = WORK_FOLDER ? resolve(WORK_FOLDER) : null;
if (workFolder) {
  if (!statSync(workFolder, { throwIfNoEntry: false })?.isDirectory()) throw new Error("WORK_FOLDER is not a folder.");
  if (workFolder === resolve(homedir()) || workFolder === resolve(workFolder, ".."))
    throw new Error("WORK_FOLDER is too broad. Choose one project folder.");
}
const folder = join(homedir(), ".claude-code-samsung"); // an empty place to answer questions from
mkdirSync(folder, { recursive: true });

const actionsFile = new URL("../actions.json", import.meta.url);
const actions = existsSync(actionsFile) ? readActions(readFileSync(actionsFile, "utf8")) : new Map();

const ask = createHome({
  actions,
  think: (question, sessionId) => askClaudeCode(question, {
    command: [CLAUDE_PATH || "claude"],
    folder, workFolder, sessionId,
    actions: describeActions(actions),
    model: CLAUDE_MODEL,
    timeLimitMs: workFolder ? 10 * 60_000 : 2 * 60_000,
  }),
});

createApp({ token: HOME_TOKEN, ask }).listen(port, host, () => {
  console.log(`Ask Claude Code is listening on http://${host}:${port}`);
  if (actions.size) console.log(`Claude Code can also do: ${[...actions.keys()].join(", ")}`);
  console.log(workFolder ? `Claude Code can change files in ${workFolder}` : "Claude Code cannot change your files.");
});
