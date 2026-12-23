// Things Claude Code may do, chosen by you in actions.json. Claude can only ask
// for one by name. This file checks the request and runs it, never Claude itself.
import { spawn } from "node:child_process";
import { homedir } from "node:os";

const MAX_OUTPUT_CHARS = 4_000;
const TIME_LIMIT_MS = 60_000;

const isText = (value) => typeof value === "string" && value.trim() !== "";

/** Checks the contents of actions.json and explains what is wrong with it. */
export function readActions(json) {
  let list;
  try { list = JSON.parse(json); } catch { throw new Error("actions.json is not valid JSON."); }
  if (!list || typeof list !== "object" || Array.isArray(list)) throw new Error("actions.json must be a list of named actions.");
  const actions = new Map();
  for (const [name, { does, run, choices = {}, confirm = true } = {}] of Object.entries(list)) {
    const wrong = (what) => { throw new Error(`actions.json: "${name}" ${what}`); };
    if (!isText(does)) wrong('needs "does", a short description.');
    if (!Array.isArray(run) || !run.length || !run.every((part) => typeof part === "string")) wrong('needs "run", a program and its arguments in a list.');
    if (typeof confirm !== "boolean") wrong('has a "confirm" that is not true or false.');
    if (/\{\w+\}/.test(run[0])) wrong("cannot let the program itself be a choice.");
    for (const [key, values] of Object.entries(choices))
      if (key === "action" || !Array.isArray(values) || !values.length || !values.every(isText)) wrong(`needs a list of texts for the choice "${key}".`);
    for (const [, key] of run.join(" ").matchAll(/\{(\w+)\}/g))
      if (!Object.hasOwn(choices, key)) wrong(`uses {${key}} but has no choices for it.`);
    actions.set(name, { name, does, run, choices, confirm });
  }
  return actions;
}

/** What Claude is told about the actions. The commands themselves stay private. */
export const describeActions = (actions) =>
  [...actions.values()].map(({ name, does, choices }) => JSON.stringify({ action: name, does, choices })).join("\n");

/** Splits Claude's reply into what to say and, if it asked for one, the action. */
export function readReply(text, actions) {
  const line = /^\s*DO:\s*(\{.*\})\s*$/m.exec(text);
  if (!line || !actions.size) return { speech: text, action: null };
  const speech = text.replace(line[0], "").trim();
  let asked;
  try { asked = JSON.parse(line[1]); } catch { return { speech, action: null, refused: true }; }
  const action = actions.get(asked.action);
  if (!action) return { speech, action: null, refused: true };
  const picked = {};
  for (const [key, values] of Object.entries(action.choices)) {
    if (!values.includes(asked[key])) return { speech, action: null, refused: true };
    picked[key] = asked[key];
  }
  const details = Object.values(picked).join(", ");
  return {
    speech,
    action: {
      name: action.name,
      confirm: action.confirm,
      label: action.does.replace(/\.$/, "") + (details ? ` (${details})` : ""),
      run: action.run.map((part) => part.replace(/\{(\w+)\}/g, (_, key) => picked[key])),
    },
  };
}

/** Runs one checked action, without a shell. Returns { promise, stop }. */
export function runAction({ run: [program, ...args] }, timeLimitMs = TIME_LIMIT_MS) {
  const env = { ...process.env };
  delete env.HOME_TOKEN;
  const child = spawn(program, args, { cwd: homedir(), env, windowsHide: true, stdio: ["ignore", "pipe", "ignore"] });
  const stop = () => child.kill();
  const timer = setTimeout(stop, timeLimitMs);
  const promise = new Promise((resolve) => {
    let output = "";
    child.stdout.setEncoding("utf8");
    child.stdout.on("data", (chunk) => { if (output.length < MAX_OUTPUT_CHARS) output += chunk; });
    child.on("error", () => resolve({ ok: false, output: "" }));
    child.on("close", (code) => resolve({ ok: code === 0, output: output.trim().slice(0, MAX_OUTPUT_CHARS) }));
  }).finally(() => clearTimeout(timer));
  return { promise, stop };
}
