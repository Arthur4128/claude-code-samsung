// Conversations: turns questions from devices into answers they can speak.
import { randomUUID } from "node:crypto";
import { BrainError } from "./brain.js";

const MAX_ANSWER_CHARS = 4_000;
const MAX_CONVERSATIONS = 100;
const IDLE_MS = 60 * 60 * 1000;
const MAX_RUNNING = 2;

const PROBLEMS = {
  not_found: "I can't find Claude Code on the computer. Please check that it is installed.",
  signed_out: "Claude Code is signed out. Please open it on the computer and sign in.",
  limit: "Claude Code has reached a usage limit. Please try again later.",
  too_long: "That took too long, so I stopped. Please try something smaller.",
  failed: "Something went wrong with Claude Code. Please try again.",
};

const GOODBYES = new Set([
  "stop", "goodbye", "good bye", "bye", "bye bye", "exit", "quit", "cancel",
  "that's all", "thats all", "that is all", "nothing", "no thanks", "no thank you",
]);

export const isGoodbye = (text) =>
  GOODBYES.has(text.toLowerCase().replace(/’/g, "'").replace(/[.!?,]/g, "").trim());

/** Removes markdown that would sound wrong when read aloud. */
export function speakable(text) {
  return text
    .replace(/```[a-z]*\n?/gi, "")
    .replace(/\[([^\]]+)\]\((?:[^)]+)\)/g, "$1")
    .replace(/^\s{0,3}(?:#{1,6}|[-*•])\s+/gm, "")
    .replace(/\*\*|__|`/g, "")
    .replace(/\s*\n+\s*/g, " ")
    .trim();
}

/**
 * @param think (question, sessionId) => { promise, stop }
 * @param waitMs how long a device waits before it hears "still working"
 */
export function createHome({ think, waitMs = 22_000 }) {
  // Devices only ever hold a random id made here. They can never name one of
  // your other Claude Code sessions, so they cannot open it.
  const conversations = new Map();
  let running = 0;

  function find(id) {
    for (const [key, c] of conversations)
      if (!c.job && Date.now() - c.used > IDLE_MS) conversations.delete(key);
    return typeof id === "string" ? conversations.get(id) : undefined;
  }

  function create() {
    if (conversations.size >= MAX_CONVERSATIONS) {
      const idle = [...conversations].find(([, c]) => !c.job);
      if (idle) conversations.delete(idle[0]);
    }
    const conversation = { id: randomUUID(), sessionId: null, job: null, used: Date.now() };
    conversations.set(conversation.id, conversation);
    return conversation;
  }

  function start(conversation, question) {
    running++;
    const { promise, stop } = think(question, conversation.sessionId);
    const outcome = promise
      .then(({ text, sessionId }) => {
        conversation.sessionId = sessionId ?? conversation.sessionId;
        return { answer: speakable(text).slice(0, MAX_ANSWER_CHARS) || "I lost my train of thought. Please ask again." };
      })
      .catch((error) => {
        const kind = error instanceof BrainError ? error.kind : "failed";
        if (kind !== "stopped") console.error("Claude Code problem:", kind); // never the question
        return { error: kind, answer: PROBLEMS[kind] ?? PROBLEMS.failed };
      })
      .finally(() => { running--; });
    conversation.job = { outcome, stop };
  }

  return async function ask(question, id) {
    let conversation = find(id);
    if (isGoodbye(question)) {
      const wasWorking = Boolean(conversation?.job);
      conversation?.job?.stop();
      if (conversation) conversations.delete(conversation.id);
      return { answer: wasWorking ? "Okay, I stopped. Goodbye!" : "Goodbye!", history: "", done: "yes" };
    }

    const late = Boolean(conversation?.job); // an earlier answer is still on its way
    if (!late) {
      if (running >= MAX_RUNNING)
        return { error: "busy", answer: "I'm busy with other questions. Please try again in a minute.", history: id ?? "", done: "no" };
      conversation ??= create();
      start(conversation, question);
    }
    conversation.used = Date.now();

    const { job } = conversation;
    let timer;
    const pause = new Promise((resolve) => { timer = setTimeout(resolve, waitMs, null); });
    const outcome = await Promise.race([job.outcome, pause]);
    clearTimeout(timer);
    if (!outcome)
      return { answer: "I'm still working on that. Say continue to hear the answer.", history: conversation.id, done: "no" };

    if (conversation.job === job) conversation.job = null;
    conversation.used = Date.now();
    return {
      ...outcome,
      answer: late ? `About your last question: ${outcome.answer}` : outcome.answer,
      history: conversation.id,
      done: "no",
    };
  };
}
