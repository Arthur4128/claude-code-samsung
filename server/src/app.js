// The small web server the devices talk to.
import { createHash, timingSafeEqual } from "node:crypto";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";

const MIN_TOKEN_LENGTH = 24;
const MAX_BODY_BYTES = 20_000;
const MAX_QUESTION_CHARS = 2_000;
const page = new URL("../web/index.html", import.meta.url);

const digest = (text) => createHash("sha256").update(text).digest();

export function createApp({ token, ask }) {
  if ((token ?? "").length < MIN_TOKEN_LENGTH)
    throw new Error(`HOME_TOKEN must have at least ${MIN_TOKEN_LENGTH} characters. Run "npm run setup".`);
  const expected = digest(token);

  return createServer(async (req, res) => {
    const send = (status, body) => {
      res.writeHead(status, { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" });
      res.end(JSON.stringify(body));
    };
    // Every failure has an "answer", so a speaker always has something to say.
    const fail = (status, error, answer) => send(status, { error, answer, history: "", done: "no" });

    try {
      const path = req.url.split("?")[0];
      if (req.method === "GET" && path === "/") {
        const html = await readFile(page);
        res.writeHead(200, { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" });
        return res.end(html);
      }
      if (path === "/health") return send(200, { ok: true });
      if (path !== "/ask") return fail(404, "not_found", "That address does not exist on this server.");
      if (req.method !== "POST") return fail(405, "method", "Please send questions with POST.");

      const given = (req.headers.authorization ?? "").replace(/^Bearer\s+/i, "");
      if (!timingSafeEqual(digest(given), expected))
        return fail(401, "unauthorized", "This device is not allowed to use the server. Please check its token.");

      const chunks = [];
      let size = 0;
      for await (const chunk of req) {
        size += chunk.length;
        if (size > MAX_BODY_BYTES) {
          res.setHeader("connection", "close");
          return fail(413, "too_long", "That was too long for me.");
        }
        chunks.push(chunk);
      }
      let body;
      try { body = JSON.parse(Buffer.concat(chunks).toString("utf8")); }
      catch { return fail(400, "bad_json", "I could not read that request."); }

      const question = typeof body?.question === "string" ? body.question.trim() : "";
      if (!question) return fail(400, "empty", "I didn't hear a question.");
      if (question.length > MAX_QUESTION_CHARS) return fail(413, "too_long", "That was too long for me.");
      return send(200, await ask(question, body.history));
    } catch (error) {
      console.error("Request failed:", error?.name);
      if (!res.headersSent) return fail(500, "server", "Something went wrong on the server.");
      res.end();
    }
  });
}
