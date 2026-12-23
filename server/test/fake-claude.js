// Stands in for Claude Code. Behaves according to the question it receives.
let question = "";
for await (const chunk of process.stdin) question += chunk;
const args = process.argv.slice(2);
const option = (name) => (args.includes(name) ? args[args.indexOf(name) + 1] : null);
const reply = (result, extra = {}) =>
  console.log(JSON.stringify({ type: "result", subtype: "success", is_error: false, result, session_id: "real-session-1", ...extra }));

if (question === "slow") await new Promise((r) => setTimeout(r, 900));
if (question === "forever") await new Promise((r) => setTimeout(r, 60_000));
if (question === "signed out") reply("Not logged in · Please run /login", { is_error: true });
else if (question === "limit") reply("You've hit your usage limit", { is_error: true });
else if (question === "crash") { console.log("oops"); process.exitCode = 1; }
else if (question.startsWith("say ")) reply(question.slice(4));
else if (question.includes("[Home server")) reply(`heard: ${question.replace(/\s+/g, " ")}`);
else reply(`**${question}** | resume=${option("--resume")} | tools=${option("--tools")} | token=${process.env.HOME_TOKEN ?? "hidden"}`);
