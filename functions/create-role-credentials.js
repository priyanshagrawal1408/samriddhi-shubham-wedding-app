"use strict";

const crypto = require("node:crypto");

function readHidden(prompt) {
  return new Promise((resolve, reject) => {
    if (!process.stdin.isTTY || typeof process.stdin.setRawMode !== "function") {
      reject(new Error("Run this script in an interactive terminal."));
      return;
    }
    process.stdout.write(prompt);
    let value = "";
    const onData = key => {
      const input = key.toString();
      if (input === "\u0003") {
        process.stdin.setRawMode(false);
        process.stdin.pause();
        reject(new Error("Cancelled."));
        return;
      }
      if (input === "\r" || input === "\n") {
        process.stdin.setRawMode(false);
        process.stdin.pause();
        process.stdin.removeListener("data", onData);
        process.stdout.write("\n");
        resolve(value);
        return;
      }
      if (input === "\u007f" || input === "\b") {
        value = value.slice(0, -1);
        return;
      }
      value += input;
      process.stdout.write("*");
    };
    process.stdin.setRawMode(true);
    process.stdin.resume();
    process.stdin.on("data", onData);
  });
}

async function main() {
  const credentials = {};
  for (const role of ["bride", "groom", "organizer"]) {
    process.stdout.write(`\n${role.toUpperCase()} shared login\n`);
    const username = (await readHidden("Username: ")).trim();
    const password = await readHidden("Password (12+ characters): ");
    if (!username || password.length < 12) {
      throw new Error("Each role needs a username and a password of at least 12 characters.");
    }
    const salt = crypto.randomBytes(16).toString("hex");
    const passwordHash = crypto.scryptSync(password, salt, 64).toString("hex");
    credentials[role] = { username, salt, passwordHash };
  }
  process.stdout.write("\nCopy this JSON into the Firebase Secret Manager value for WEDDING_ROLE_CREDENTIALS:\n");
  process.stdout.write(`${JSON.stringify(credentials)}\n`);
}

main().catch(error => {
  process.stderr.write(`${error.message}\n`);
  process.exitCode = 1;
});
