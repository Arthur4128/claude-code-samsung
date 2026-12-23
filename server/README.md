# Server

A small program that passes questions from your devices to Claude Code and returns answers they can speak. It has no dependencies and does not log questions or answers.

## Start it

You need [Node.js](https://nodejs.org) 20.6 or later and [Claude Code](https://code.claude.com/docs), installed and signed in. Check Claude Code first:

```sh
claude -p "Say hello"
```

Then, in this folder:

```sh
npm run setup   # creates .env with a random home token
npm start
```

Open <http://127.0.0.1:8787>, enter the `HOME_TOKEN` from `.env` and ask something.

## Let your devices reach it

1. In `.env`, set `HOST=0.0.0.0` and start the server again. If your computer asks, allow it on **private** networks only.
2. Find the computer's address on your network, such as `192.168.1.20`. Your devices use `http://192.168.1.20:8787`. Reserve that address in your router so it doesn't change.
3. Turn off automatic sleep on the computer.

This connection is not encrypted, so use it only on a home network you trust. **Never forward this port to the internet.** For access away from home, use a private network such as [Tailscale](https://tailscale.com).

Bixby is the exception: Samsung's servers make the request, so it needs a public `https://` address. See the [Bixby guide](../README.md#2-the-bixby-capsule).

## What Claude Code may do

| | Default | With `WORK_FOLDER` |
|---|---|---|
| Search and read the web | Yes | No |
| Read and change files | No | Only in that folder |
| Run commands | No | No |
| Your connected services, hooks and plugins | No | No |

Files and web are never on together. Otherwise, text hidden in a web page could trick Claude into sending your files somewhere.

### Let it work on files

Set `WORK_FOLDER` in `.env` to **one** folder, then restart the server. You can then say "add bread to my shopping list" or "fix the title on my web page".

Think twice: anyone who can speak to your devices can change those files. Keep a backup or use git, choose a folder without private documents, and never combine this with a public address.

## Slow answers

A device waits up to 22 seconds. After that it says "I'm still working on that", and saying "continue" fetches the answer. "Stop" cancels the work. Questions are limited to 2 minutes and file work to 10. For faster answers, try `CLAUDE_MODEL=haiku` in `.env`.

## API

`POST /ask` with the header `Authorization: Bearer HOME_TOKEN` and `{"question": "...", "history": "..."}` returns `{"answer": "...", "history": "...", "done": "no"}`.

- `history` identifies the conversation. Send it back unchanged with the next question, or leave it empty to start over.
- `done` is `"yes"` after "goodbye", "stop" or "that's all".
- Errors also include an `answer`, so a speaker always has something to say.

Conversations are forgotten by devices after an hour without questions, or when the server restarts.

## Tests

`npm test` uses a stand-in for Claude Code, so it needs no sign-in and uses none of your limits.
