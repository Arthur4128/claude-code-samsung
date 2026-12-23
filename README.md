# Claude Code on Samsung TV and Family Hub fridge

Ask [Claude Code](https://code.claude.com/docs) questions on your Samsung TV or Family Hub fridge, from a web page or, experimentally, through Bixby.

```
You ──► TV or fridge ──► web page or Bixby ──► your computer (Claude Code)
```

The device is the ears and the mouth. **Claude Code is the brain.** It uses the Claude Code you already have, with your own sign-in, so there is no API key to set up. **The computer must be on**, with the server running. A mini PC works too.

**Status: early version, not yet tested on a Samsung device.** There are two ways in. Start with the first.

| | Web page | Bixby capsule |
|---|---|---|
| Where it works | Any TV, fridge, tablet or phone with a web browser | Bixby devices that accept capsules |
| How you ask | On-screen keyboard, or its microphone if it has one | "Hi Bixby, ask Home Claude…" |
| Remembers the conversation | Yes | No, each question stands alone |
| Where the server must be | On your home network | On a public `https://` address |
| Extra accounts | None | Samsung developer account |
| Status | Tested in a desktop browser, not on a Samsung device | **Experimental**: never compiled or run |

## What it can do

- **Answer questions**, with follow-ups, and search the web for news, weather or scores.
- **Work on files in one folder**, only if you [turn that on](server#let-it-work-on-files). It is off by default.

It never runs commands, and it does not control lights, music or the device itself.

## Get started

**Let Claude Code set it up.** You don't need to know how to program. Install [Claude Code](https://code.claude.com/docs), open this folder in it and say:

> Help me set this up from scratch, step by step.

It reads [CLAUDE.md](CLAUDE.md) and guides you.

**Or do it by hand.** Set up the [server](server) first, then continue below.

## 1. The web page

Your [server](server) already serves it, and Claude Code answers from your computer. On the TV or fridge, open the browser and go to:

```
http://YOUR-COMPUTER:8787/
```

Enter your home token once. The screen remembers it, so add the page to your favourites.

To avoid typing the token on a TV, open `http://YOUR-COMPUTER:8787/#token=YOUR_HOME_TOKEN` instead. The page removes the token from the address bar. Treat that link like a password.

If an answer takes long, the screen says so. Enter "continue" to get it.

Anyone who can use the screen can use your Claude Code account. **Disconnect this screen** removes the token.

Reading answers aloud and the **Speak** button appear only when the browser supports them. Many browsers allow the microphone only on `https://` pages, so expect to use the on-screen keyboard. Some send speech to their maker for recognition.

## 2. The Bixby capsule

A capsule is to Bixby what a skill is to Alexa. Samsung's [list of targets](https://bixbydevelopers.com/dev/docs/reference/type/capsule.targets.target) includes TVs and Family Hub fridges in US English, which this capsule uses. We don't know whether the newer AI version of Bixby still runs personal capsules. That is the first thing to find out.

Bixby calls your server from Samsung's side, so a home address such as `192.168.1.20` will not work. You need a tunnel with an `https://` address, such as [Cloudflare Tunnel](https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/). That puts your server on the internet, protected only by the home token. Use it for testing, close it afterwards, and never with `WORK_FOLDER` turned on.

1. Create an account and a team in the [Bixby Developer Center](https://bixbydevelopers.com), then install Bixby Developer Studio.
2. Open the `bixby-capsule` folder in the Studio.
3. In `capsule.bxb`, replace `yourteam` with your team namespace.
4. In `resources/base/capsule.properties`, set your public server address.
5. In the Developer Center, under **Configuration & Secrets**, add a secret called `home.token`. Never put the token in a file.
6. Teach it to understand questions. Training files can only be made in the Studio: open **Training**, choose the `en` source and add each sentence below. Set the goal to `AskClaude` and mark the words in brackets as `Question`.
   - [why is the sky blue]
   - [how long should I boil an egg]
   - [what is the capital of Australia]
   - tell me [how rainbows form]
   - explain [what a black hole is]
   - I want to know [who invented the telephone]
7. Compile the training, then try it in the Studio's simulator as a TV and as a fridge.
8. Follow Samsung's **On-Device Testing** guide to try it on your own device.

Bixby waits at most 30 seconds. If Claude Code needs longer than 22, Bixby says it is still working, but this version cannot fetch that answer later. Ask something shorter.

## Good to know

- **Usage.** Questions count towards your Claude Code usage limits, or are billed if you signed in with an API account.
- **Personal use.** Your server uses your own Claude Code account. Don't offer it to other people as a service, and check Anthropic's terms for your plan.
- **Privacy.** Questions go to Anthropic, and sometimes to web searches. The device or browser maker may process your voice. Claude Code keeps session transcripts on the computer, like any other session.
- **Anyone who can talk to a connected device can use it**, guests and children included.
- **Not for emergencies**, and answers can be wrong.

## Help wanted

The server has automated tests with a stand-in for Claude Code, but nobody has confirmed a real answer or real hardware yet. Does the [web page](#1-the-web-page) work in your TV or fridge browser? Does the [Bixby capsule](#2-the-bixby-capsule) compile and run?

Please open an issue with the model, software version, what you tried and what happened. "It didn't work" is just as useful. Never include your home token.

## Other devices

The same idea for [HomePod](https://github.com/Arthur4128/claude-code-homepod) and [Apple TV](https://github.com/Arthur4128/claude-code-apple-tv).

## License

[MIT](LICENSE). This is an unofficial community project. It is not affiliated with or endorsed by Anthropic, Apple or Samsung, and their names and trademarks belong to them.
