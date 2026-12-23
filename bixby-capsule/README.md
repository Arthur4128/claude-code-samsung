# Bixby capsule (experimental)

**Never compiled or run.** Start with the web page in the [main README](../README.md).

A capsule is to Bixby what a skill is to Alexa. Samsung's [list of targets](https://bixbydevelopers.com/dev/docs/reference/type/capsule.targets.target) includes TVs and Family Hub fridges in US English, which this capsule uses. We don't know whether the newer AI version of Bixby still runs personal capsules. That is the first thing to find out.

Bixby calls your server from Samsung's side, so a home address such as `192.168.1.20` will not work. You need a tunnel with an `https://` address, such as [Cloudflare Tunnel](https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/). That puts your server on the internet, protected only by the home token. Use it for testing, close it afterwards, and never with `WORK_FOLDER` or `actions.json`.

1. Create an account and a team in the [Bixby Developer Center](https://bixbydevelopers.com), then install Bixby Developer Studio.
2. Open this folder in the Studio.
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
