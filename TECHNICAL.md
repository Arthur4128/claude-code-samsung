# Technical reference

For installation, see the [README](README.md). The server is a small Node.js program with no dependencies. It passes each question to Claude Code (`claude -p`) and returns an answer the device can speak.

## What Claude Code may do

| | Default | With `WORK_FOLDER` |
|---|---|---|
| Search and read the web | Yes | No |
| Read and change files | No | Only in that folder |
| Do things from your list | Only if you create `actions.json` | Only if you create `actions.json` |
| Run any other command | No | No |
| Your connected services, hooks and plugins | No | No |

Files and web are never on together. Otherwise, text hidden in a web page could trick Claude into sending your files somewhere.

### Let it do things

Copy `server/actions.example.json` to `server/actions.json`, keep only what you want, and restart the server. The examples are for Mac and Linux, and the light needs [Home Assistant](https://www.home-assistant.io/docs/automation/trigger/#webhook-trigger). Claude Code can help you write actions for your own computer.

```json
{
  "light": {
    "does": "Turn a light on or off",
    "run": ["curl", "-sf", "-X", "POST", "http://homeassistant.local:8123/api/webhook/{room}-{state}"],
    "choices": { "room": ["kitchen", "bedroom"], "state": ["on", "off"] },
    "confirm": false
  }
}
```

| Field | Meaning |
|---|---|
| `does` | What it does, in a few words. Claude reads this to decide when to use it, and you hear it when asked to confirm |
| `run` | The program and its arguments, as a list. No shell is involved |
| `choices` | The only values allowed for each `{name}` in `run` |
| `confirm` | Needs a spoken "yes" first. On unless you write `false` |

How it stays under control:

- Claude can only ask for an action by name. The server checks the name and choices against your list and runs it. Claude never writes a command.
- "Yes" works once, for the action just named, within two minutes.
- An action has 60 seconds. "Stop" cancels it. One question can run up to three actions.
- What the program prints is sent to Claude so it can tell you the result. Don't list programs that print passwords.
- `actions.json` can hold private addresses, so git ignores it.

Use `"confirm": false` only for things you would let any visitor do. A misleading web page could also try to trigger an action, and the spoken "yes" is what stops it. Leave out anything that deletes, buys, sends messages or unlocks doors.

### Let it work on files

Set `WORK_FOLDER` in `.env` to **one** folder, then restart the server. You can then say "add bread to my shopping list" or "fix the title on my web page".

Think twice: anyone who can speak to your device can change those files. Keep a backup or use git, choose a folder without private documents, and never combine this with a public address.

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

## Privacy and safety

- Questions go to Anthropic, and sometimes to web searches. The maker of the device or browser may process your voice.
- The server does not log questions or answers. Claude Code keeps session transcripts on the computer, like any other session.
- Traffic on your home network is not encrypted, so use a network you trust. **Never forward the port to the internet.** For access away from home, use a private network such as [Tailscale](https://tailscale.com).
- Anyone who can use the device can use your Claude Code account, guests and children included.
- The server uses your own account. Don't offer it to other people as a service, and check Anthropic's terms for your plan.
- Answers can be wrong. Don't rely on it in an emergency.

## Settings

All in `server/.env`. Restart the server after a change.

| Name | Meaning |
|---|---|
| `HOME_TOKEN` | The password your device uses |
| `HOST` | `127.0.0.1` for this computer only, `0.0.0.0` for the home network |
| `PORT` | `8787` unless you change it |
| `CLAUDE_PATH` | Full path to Claude Code, if the server cannot find it |
| `CLAUDE_MODEL` | A Claude Code model name, such as `haiku` for faster answers |
| `WORK_FOLDER` | The one folder Claude Code may change. Off by default |
