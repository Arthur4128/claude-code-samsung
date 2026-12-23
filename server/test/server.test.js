import test, { after, before } from "node:test";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { tmpdir } from "node:os";
import { describeActions, readActions, readReply } from "../src/actions.js";
import { createApp } from "../src/app.js";
import { askClaudeCode, claudeArguments } from "../src/brain.js";
import { createHome, isGoodbye, speakable } from "../src/home.js";

const token = "a-long-home-token-for-tests";
const fake = [process.execPath, fileURLToPath(new URL("fake-claude.js", import.meta.url))];
const servers = [];
before(() => { process.env.HOME_TOKEN = "must-not-leak"; });
after(() => servers.forEach((s) => { s.closeAllConnections(); s.close(); }));

async function open({ actions, command = fake, waitMs = 10_000, timeLimitMs = 15_000 } = {}) {
  const ask = createHome({
    actions, waitMs,
    think: (question, sessionId) => askClaudeCode(question, { command, folder: tmpdir(), sessionId, timeLimitMs }),
  });
  const server = createApp({ token, ask });
  servers.push(server);
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  const base = `http://127.0.0.1:${server.address().port}`;
  const send = async (body, { auth = `Bearer ${token}`, method = "POST", path = "/ask" } = {}) => {
    const res = await fetch(base + path, {
      method, headers: { authorization: auth },
      body: method === "GET" ? undefined : typeof body === "string" ? body : JSON.stringify(body),
    });
    return { status: res.status, ...(await res.json()) };
  };
  return { base, send };
}

test("Claude Code answers, and follow-ups resume the same session", async () => {
  const { send } = await open();
  const first = await send({ question: " hello ", history: "" });
  assert.equal(first.status, 200);
  assert.equal(first.answer, "hello | resume=null | tools=WebSearch,WebFetch | token=hidden");
  const second = await send({ question: "again", history: first.history });
  assert.match(second.answer, /^again \| resume=real-session-1/);
  assert.equal(second.history, first.history);
});

test("a device cannot open another Claude Code session", async () => {
  const { send } = await open();
  await send({ question: "hello" });
  const r = await send({ question: "hi", history: "real-session-1" });
  assert.match(r.answer, /resume=null/);
  assert.notEqual(r.history, "real-session-1");
});

test("a question that looks like an option stays a question", async () => {
  const { send } = await open();
  const r = await send({ question: '--dangerously-skip-permissions "; rm -rf x' });
  assert.match(r.answer, /^--dangerously-skip-permissions "; rm -rf x \| resume=null \| tools=WebSearch,WebFetch/);
});

test("a slow answer is delivered later", async () => {
  const { send } = await open({ waitMs: 100 });
  const first = await send({ question: "slow" });
  assert.match(first.answer, /still working/);
  await new Promise((r) => setTimeout(r, 1500));
  const later = await send({ question: "continue", history: first.history });
  assert.match(later.answer, /^About your last question: slow/);
});

test("goodbye stops the work", async () => {
  const { send } = await open({ waitMs: 100 });
  const first = await send({ question: "forever" });
  const bye = await send({ question: "Stop.", history: first.history });
  assert.deepEqual([bye.answer, bye.done, bye.history], ["Okay, I stopped. Goodbye!", "yes", ""]);
  assert.equal((await send({ question: "that’s all" })).answer, "Goodbye!");
  assert.equal(isGoodbye("how do I stop a leak"), false);
});

test("only two questions run at once", async () => {
  const { send } = await open({ waitMs: 100 });
  const a = await send({ question: "forever" });
  const b = await send({ question: "forever" });
  assert.equal((await send({ question: "hello" })).error, "busy");
  for (const { history } of [a, b]) await send({ question: "stop", history });
});

test("problems become spoken answers", async () => {
  const { send } = await open();
  assert.equal((await send({ question: "signed out" })).error, "signed_out");
  assert.equal((await send({ question: "limit" })).error, "limit");
  assert.equal((await send({ question: "crash" })).error, "failed");
  const missing = await open({ command: ["claude-code-that-does-not-exist"] });
  assert.equal((await missing.send({ question: "hi" })).error, "not_found");
  const slow = await open({ timeLimitMs: 300 });
  assert.equal((await slow.send({ question: "forever" })).error, "too_long");
});

test("only devices with the token get in", async () => {
  const { send } = await open();
  assert.equal((await send({ question: "hi" }, { auth: "Bearer wrong" })).status, 401);
  assert.equal((await send({ question: "hi" }, { auth: "" })).status, 401);
  assert.throws(() => createApp({ token: "", ask() {} }), /24 characters/);
  assert.throws(() => createApp({ token: undefined, ask() {} }), /24 characters/);
});

test("bad requests get a spoken answer", async () => {
  const { send, base } = await open();
  for (const [body, status] of [["{", 400], ["null", 400], [{}, 400], [{ question: " " }, 400], [{ question: "a".repeat(2001) }, 413], ["a".repeat(20_001), 413]]) {
    const r = await send(body);
    assert.equal(r.status, status);
    assert.ok(r.answer.length > 5);
  }
  assert.equal((await send(null, { method: "GET" })).status, 405);
  assert.equal((await send({}, { path: "/x" })).status, 404);
  assert.match(await (await fetch(base)).text(), /Ask Claude Code/);
});

test("questions never get files, and work never gets the web or commands", () => {
  const value = (args, name) => args[args.indexOf(name) + 1];
  const questions = claudeArguments({});
  const work = claudeArguments({ workFolder: "/x" });
  assert.equal(value(questions, "--tools"), "WebSearch,WebFetch");
  assert.equal(value(work, "--tools"), "Read,Glob,Grep,Edit,Write");
  for (const args of [questions, work]) {
    assert.equal(value(args, "--permission-mode"), "dontAsk");
    assert.ok(args.includes("--safe-mode") && args.includes("--strict-mcp-config"));
  }
});

test("markdown is removed but ordinary symbols stay", () => {
  assert.equal(speakable("## Tips\n- **One**\n- `two`\n[Site](https://x.y)"), "Tips One two Site");
  assert.equal(speakable("5 * 3 = 15, and -2 is negative"), "5 * 3 = 15, and -2 is negative");
});

const print = (code) => [process.execPath, "-e", code];
const actions = readActions(JSON.stringify({
  light: { does: "Turn a light on or off.", run: [...print("console.log('light', process.argv[1], process.env.HOME_TOKEN ?? 'hidden')"), "{room}-{state}"], choices: { room: ["kitchen"], state: ["on", "off"] }, confirm: false },
  quiet: { does: "Do something quietly", run: print(""), confirm: false },
  broken: { does: "Fail", run: print("process.exit(3)"), confirm: false },
  missing: { does: "Run a missing program", run: ["program-that-does-not-exist"], confirm: false },
  endless: { does: "Never finish", run: print("setInterval(() => {}, 1000)"), confirm: false },
  restart: { does: "Restart the computer", run: print("console.log('restarted')") },
}));

test("Claude Code can do things from the list, and hears the result", async () => {
  const { send } = await open({ actions });
  const light = await send({ question: 'say On it.\nDO: {"action":"light","room":"kitchen","state":"on"}' });
  assert.match(light.answer, /^heard: \[Home server: "light" finished\..*light kitchen-on hidden$/);
  const quiet = await send({ question: 'say DO: {"action":"quiet"}', history: light.history });
  assert.equal(quiet.answer, "Done.");
  const next = await send({ question: "thanks", history: light.history });
  assert.match(next.answer, /"quiet" finished\.\] thanks$/);
});

test("actions need a spoken yes unless you turn that off", async () => {
  const { send } = await open({ actions });
  const restart = 'say DO: {"action":"restart"}';
  const first = await send({ question: restart });
  assert.equal(first.answer, "Please confirm: Restart the computer. Yes or no?");
  assert.match((await send({ question: "Yes, please.", history: first.history })).answer, /restarted$/);
  assert.doesNotMatch((await send({ question: "yes", history: first.history })).answer, /restarted/); // works once

  const second = await send({ question: restart });
  assert.equal((await send({ question: "No.", history: second.history })).answer, "Okay, I won't.");
  assert.doesNotMatch((await send({ question: "yes", history: second.history })).answer, /restarted/);

  const third = await send({ question: restart });
  await send({ question: "what time is it", history: third.history });
  assert.doesNotMatch((await send({ question: "yes", history: third.history })).answer, /restarted/);
  assert.doesNotMatch((await send({ question: "yes" })).answer, /restarted/); // another conversation
});

test("anything outside the list is refused", async () => {
  const { send } = await open({ actions });
  for (const asked of ['{"action":"format_disk"}', '{"action":"light","room":"kitchen; rm -rf /","state":"on"}', '{"action":"light"}', '{"action":"__proto__"}', "{broken}"])
    assert.equal((await send({ question: `say DO: ${asked}` })).answer, "I can't do that one.");
  const none = await open();
  assert.match((await none.send({ question: 'say Hi\nDO: {"action":"restart"}' })).answer, /^Hi DO:/); // no list, nothing runs
});

test("actions that fail or never finish are reported and stopped", async () => {
  const { send } = await open({ actions, waitMs: 1500 });
  for (const name of ["broken", "missing"])
    assert.equal((await send({ question: `say DO: {"action":"${name}"}` })).answer, "I tried, but that didn't work.");
  const endless = await send({ question: 'say DO: {"action":"endless"}' });
  assert.match(endless.answer, /still working/);
  assert.equal((await send({ question: "stop", history: endless.history })).answer, "Okay, I stopped. Goodbye!");
});

test("mistakes in actions.json are explained", () => {
  const bad = (action, message) => assert.throws(() => readActions(JSON.stringify({ x: action })), message);
  assert.throws(() => readActions("{"), /valid JSON/);
  bad({ run: ["a"] }, /needs "does"/);
  bad({ does: "a", run: "rm -rf" }, /needs "run"/);
  bad({ does: "a", run: ["{program}"], choices: { program: ["b"] } }, /program itself/);
  bad({ does: "a", run: ["a", "{room}"] }, /no choices/);
  bad({ does: "a", run: ["a"], confirm: "no" }, /true or false/);
});

test("Claude Code is told what it may do, but not the commands", async () => {
  const told = describeActions(actions);
  assert.match(told, /"action":"light"/);
  assert.doesNotMatch(told, /argv|console/);
  const { readFile } = await import("node:fs/promises");
  assert.equal(readActions(await readFile(new URL("../actions.example.json", import.meta.url), "utf8")).size, 4);
  assert.equal(readReply("Just talking.", actions).action, null);
});
