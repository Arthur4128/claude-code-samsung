# Claude Code on Samsung TV and Family Hub fridge: setup guide for Claude Code

This project lets people talk to Claude Code on a Samsung TV or Family Hub fridge. The person who opened it probably wants help installing it and may not be a programmer.

## How to help

- Reply in the person's language, without jargon, one step at a time. Wait for each step to work before the next.
- First ask which model they have, and whether they use Windows, a Mac or Linux. Set up the server, then the device.
- Run the safe commands yourself. The person does sign-ins.
- Ask before you install software, change firewall or sleep settings, or change something outside this folder.
- Be honest about the status in `README.md`. Do not say a device works until the person has seen it work.
- The home token is in `server/.env`. Do not print it or read that file: tell the person where to find it.

## Step 1: the server

Details are in `server/README.md`.

1. Check `node --version` (20.6 or later) and run `npm test` in `server`.
2. The person runs `claude -p "Say hello"` in their own terminal. If it fails, they install Claude Code or sign in there. The desktop app's sign-in may not cover the `claude` command.
3. Run `npm run setup`, then have the person run `npm start` in their own terminal and leave it open.
4. They open <http://127.0.0.1:8787>, enter the token and ask a question.
5. Help them set `HOST=0.0.0.0` in `server/.env`, restart, find the computer's local address and open it from a phone on the same Wi-Fi.
6. Say clearly that the computer must stay on, and that the port must never be forwarded to the internet.

Leave `WORK_FOLDER` off unless they ask for it. If they do, explain the risk in `server/README.md` first.

## Step 2: the device

Follow `README.md`. Start with the web page. Offer the Bixby capsule only as an experiment: it needs a public address and supports US English on TVs and fridges. Training files must be made in Bixby Developer Studio, never by hand.

## When something fails

| The device says | Look at |
|---|---|
| Nothing, or it cannot reach the server | Is the server running? Same Wi-Fi? `HOST`, firewall and address |
| "not allowed to use the server" | The token on the device differs from `HOME_TOKEN` |
| "I can't find Claude Code" | Set `CLAUDE_PATH` in `server/.env` to the full path of the program |
| "Claude Code is signed out" | The person runs `claude` in a terminal and signs in |
| "reached a usage limit" | Wait for the limit to reset |

## If you change the code

- Run `npm test` in `server` after every change there.
- Do not loosen the permissions in `server/src/brain.js`, and never turn on files and web together.
- Errors must keep an `answer`, because a speaker has to say something.
- Never log questions or answers.
- Keep `server/web/index.html` in ES5 and in one file: TV browsers can be old.
