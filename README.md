# 📺 claude-code-samsung — make your Samsung TV and fridge smarter with Claude Code

> **Early version.** Nobody has confirmed it on a real Samsung TV or Family Hub fridge yet. See [what has been tested](#-what-has-been-tested).

Ask anything on your Samsung TV or Family Hub fridge and let **Claude Code** answer. The screen shows the question and the answer. Claude Code, running on your computer, does the thinking.

```
You ──► TV or fridge browser ──► your computer ──► Claude Code
```

---

## ✨ What makes it different

### The screen is the ears and the mouth. Claude Code is the brain.

| | Who | What it does |
|---|---|---|
| 👂 **Ears** | The page on your TV or fridge | Takes your question |
| 🧠 **Brain** | **Claude Code** on your computer | Understands, thinks, searches and gets things done |
| 👄 **Mouth** | The page on your TV or fridge | Shows the answer, and reads it aloud if the browser can |

Your TV or fridge does what it knows. **Claude Code does what it can't.**

Open the page and ask for something the TV or fridge cannot do:

> **You:** "Check how much space is left on my computer."
> **Claude Code:** runs the check on your computer.
> **Screen:** "You have about 200 gigabytes left."

It can do anything you put on its **[list of actions](TECHNICAL.md#let-it-do-things)**: open an app, turn on a light through your smart home system, run a script. You decide what is on the list. Nothing else can run, and important actions need a spoken "yes".

**One limit:** the TV's own assistant does not hand over by itself. You ask on the page.

---

## 💡 Not a programmer? This is for you

You set this up **by talking to Claude Code**. You don't need to know how to program or remember any commands.

1. Install [Claude Code](https://code.claude.com/docs/en/setup).
2. [Download this project](https://github.com/Arthur4128/claude-code-samsung/archive/refs/heads/main.zip), unzip it and open the folder in Claude Code.
3. Ask, in these words:

   > *"Help me set up Claude Code on my Samsung TV or fridge from scratch, step by step. Guide me and run the commands for me."*

Everything Claude Code needs to know is in [`CLAUDE.md`](CLAUDE.md), which it reads by itself. The steps below show you the way, and also work if you prefer to do it by hand. 🙂

---

## ✅ What you need

| What | Where | Cost |
|---|---|---|
| A **Claude Code** account | [claude.com](https://claude.com/pricing) | Paid plan or API credit (see below) |
| A **computer that stays on** (Windows, Mac or Linux) | — | — |
| **Node.js** 20.6 or later | [nodejs.org](https://nodejs.org) | Free |
| A **Samsung TV** or **Family Hub fridge** with a web browser | — | — |

---

## ⚠️ The one required cost: Claude Code

Claude Code [does not work with the free Claude plan](https://code.claude.com/docs/en/setup). You need a paid plan, such as Pro or Max, or a Console account with API credit. If you already use Claude Code, you have this.

> Without it, your Samsung TV or fridge will say that Claude Code is signed out, even if everything else is right.

---

## 🚀 Step by step (7 steps)

> Remember: you can ask Claude Code to do these with you.

1. **Install Claude Code and sign in.** On the computer that will stay on:

   Windows (PowerShell):
   ```powershell
   irm https://claude.ai/install.ps1 | iex
   ```
   Mac or Linux:
   ```sh
   curl -fsSL https://claude.ai/install.sh | bash
   ```
   Open a **new** terminal, run `claude` and sign in through the browser. Then check that it answers:
   ```sh
   claude -p "Say hello"
   ```

2. **Get this project.** Install [Node.js](https://nodejs.org), then [download the project](https://github.com/Arthur4128/claude-code-samsung/archive/refs/heads/main.zip) and unzip it.

3. **Start the server.** This is the small program that connects your Samsung TV or fridge to Claude Code. In a terminal inside the project's `server` folder:
   ```sh
   npm run setup
   npm start
   ```
   The first command creates `server/.env` with your **home token**, the password your device will use. Leave the window open: closing it stops the server.

4. **Ask the first question on the computer.** Open <http://127.0.0.1:8787>, enter the token from `server/.env` and ask something. Don't go on until you get an answer.

   To open that file, use a second terminal in the same folder and run `notepad .env` on Windows or `open -e .env` on a Mac.

5. **Let your home network reach it.**
   - In `server/.env`, change `HOST=127.0.0.1` to `HOST=0.0.0.0`. Press **Ctrl + C** in the server window and run `npm start` again.
   - If the computer asks about the firewall, allow **private** networks only.
   - Find the computer's address: `ipconfig` on Windows (the *IPv4* line), `ipconfig getifaddr en0` on a Mac, `hostname -I` on Linux. It looks like `192.168.1.20`.
   - On your phone, on the same Wi-Fi, open `http://192.168.1.20:8787` with your own address. You should see the same page.
   - Turn off automatic sleep on the computer.

6. **Open the page on the TV or fridge.** In its web browser, go to `http://YOUR-COMPUTER:8787/` with the address from step 5. Enter your home token once and add the page to your favourites. To avoid typing the token, open `http://YOUR-COMPUTER:8787/#token=YOUR_HOME_TOKEN` instead, and treat that link like a password.

7. **Try it** 🎉 Type a question with the on-screen keyboard and choose **Ask**.

> 🔒 **Never open port 8787 to the internet**, and never share your home token.

---

## 🗣️ Everyday use

- Open the page from your favourites and ask. You can ask follow-ups.
- Enter **"continue"** if it says it is still working on the answer.
- **Disconnect this screen** removes your token from the TV or fridge.

> The **Speak** button and spoken answers appear only if the browser supports them. Many browsers allow the microphone only on `https://` pages, so expect to type.

**Want to use your voice?** There is an experimental [Bixby capsule](bixby-capsule), for "Hi Bixby, ask Home Claude…". It has never been compiled and needs a public address, so start with the page.

It answers questions and searches the web from the start. Two more abilities are off until you turn them on: [doing things from your list](TECHNICAL.md#let-it-do-things) and [working on files in one folder](TECHNICAL.md#let-it-work-on-files). Ask Claude Code to help you set them up.

If it asks you to confirm an action, answer **"yes"** or **"no"**.

---

## 💰 Costs

- **Claude Code:** each question counts towards your plan's usage limits, or is billed if you use API credit.
- **This project:** free. It needs no server rental or cloud account.

---

## 🧪 What has been tested

| Part | Result |
|---|---|
| Server | ✅ Automated tests, with a stand-in for Claude Code |
| Actions: running, confirming, refusing | ✅ Automated tests, with a stand-in for Claude Code |
| A real answer from Claude Code | ❌ Not tested yet |
| Page in a desktop browser | ✅ Works, with a stand-in for Claude Code |
| Page on a real Samsung TV or fridge | ❌ Not tested yet |
| Bixby capsule | ❌ Never compiled |

**You can help.** Does the page work in your TV or fridge browser? Does the [Bixby capsule](bixby-capsule) compile? Please [open an issue](https://github.com/Arthur4128/claude-code-samsung/issues) with the model, software version and what happened. "It didn't work" is just as useful. Never include your home token.

---

## 🧠 Technical details and pitfalls (for Claude Code, not for you)

The exact commands, the architecture and the **setup pitfalls** are in [`CLAUDE.md`](CLAUDE.md). Claude Code reads it automatically, so you don't have to.

## 📚 Full technical reference

Permissions, privacy, file access, slow answers and the API are in [TECHNICAL.md](TECHNICAL.md).

## 🏠 Other devices

[HomePod](https://github.com/Arthur4128/claude-code-homepod) · [Apple TV](https://github.com/Arthur4128/claude-code-apple-tv)

## ✍️ Credits

Made by [Arthur4128](https://github.com/Arthur4128) with Claude Code. The idea and the way this repository is organised were inspired by [alexa-claude](https://github.com/anagsoares/alexa-claude), by Ana G. Soares, which brings Claude to Alexa. The code here is new.

## License

MIT, see [LICENSE.md](LICENSE.md). This is an unofficial community project. It is not affiliated with or endorsed by Anthropic, Apple, Samsung or Amazon, and their names and trademarks belong to them.
