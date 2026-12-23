// Creates .env with a random home token. Never replaces an existing one.
import { randomBytes } from "node:crypto";
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const file = fileURLToPath(new URL("../.env", import.meta.url));
const text = `# The password your devices use. Keep it private.
HOME_TOKEN=${randomBytes(24).toString("base64url")}

# 127.0.0.1 = this computer only. 0.0.0.0 = every device on your home network.
HOST=127.0.0.1
PORT=8787

# Optional. Full path to Claude Code, if the server cannot find it.
# CLAUDE_PATH=

# Optional. A Claude Code model name, such as haiku or sonnet.
# CLAUDE_MODEL=

# Optional and risky: lets anyone who can talk to your devices read and change
# the files in this one folder. Leave it out to only answer questions.
# WORK_FOLDER=
`;
try {
  writeFileSync(file, text, { flag: "wx", mode: 0o600 });
  console.log(`Created ${file}\nYour home token is inside. Next: npm start`);
} catch (error) {
  if (error.code !== "EEXIST") throw error;
  console.log(`${file} already exists, so nothing was changed.`);
}
