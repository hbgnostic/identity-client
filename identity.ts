import crypto from "crypto";
import { PrivateKey, SignedMessage, Utils } from "@bsv/sdk";
import { loadOrCreateSeed } from "./seed";
import * as readline from "readline";

// Fixed label: this key is ONLY for identity
const IDENTITY_LABEL = "IDENTITY_KEY_V1";

export function deriveIdentityPrivateKey(): PrivateKey {
  const seed = loadOrCreateSeed();

  // Deterministic 32-byte key material
  const keyBytes = crypto
    .createHmac("sha256", seed)
    .update(IDENTITY_LABEL, "utf8")
    .digest();

  return PrivateKey.fromHex(keyBytes.toString("hex"));
}

export function identityPublicKeyHex(): string {
  return deriveIdentityPrivateKey().toPublicKey().toString();
}

// SIGN: returns raw signature bytes
export function signWithIdentity(messageText: string): number[] {
  const priv = deriveIdentityPrivateKey();
  const msgBytes = Utils.toArray(messageText, "utf8");

  return SignedMessage.sign(msgBytes, priv);
}

// VERIFY: expects raw signature bytes
export function verifyWithIdentity(
  messageText: string,
  signature: number[]
): boolean {
  const msgBytes = Utils.toArray(messageText, "utf8");
  return SignedMessage.verify(msgBytes, signature);
}

// Encode signature as base64 for easy copy/paste
function encodeSignature(sig: number[]): string {
  return Buffer.from(sig).toString("base64");
}

// Decode base64 signature back to number array
export function decodeSignature(encoded: string): number[] {
  return Array.from(Buffer.from(encoded, "base64"));
}

// Read multiline input from STDIN until user types "END" on its own line
async function readMessageFromStdin(): Promise<string> {
  const chunks: string[] = [];
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
    terminal: true,
  });

  return new Promise((resolve) => {
    rl.on("line", (line) => {
      if (line.trim() === "END") {
        rl.close();
        resolve(chunks.join("\n"));
      } else {
        chunks.push(line);
      }
    });
  });
}

// Ask a yes/no question on the terminal
function askConfirmation(question: string): Promise<boolean> {
  return new Promise((resolve) => {
    const rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout,
    });

    rl.question(question, (answer) => {
      rl.close();
      const response = answer.trim().toLowerCase();
      resolve(response === "y" || response === "yes");
    });
  });
}

// CLI: sign command
async function runSignCommand(skipConfirmation: boolean) {
  console.log(
    "Paste the message to sign, then type END on a new line and press Enter:\n"
  );

  // Read entire message from STDIN
  const message = await readMessageFromStdin();

  if (!message || message.trim().length === 0) {
    console.error("\nError: No message provided");
    process.exit(1);
  }

  // Echo the message back
  console.log();
  console.log("=".repeat(70));
  console.log("MESSAGE TO BE SIGNED (EXACT TEXT)");
  console.log("=".repeat(70));
  console.log(message);
  console.log("=".repeat(70));
  console.log();

  // Ask for confirmation unless --yes flag is provided
  if (!skipConfirmation) {
    const confirmed = await askConfirmation("Sign this message? (y/n): ");
    if (!confirmed) {
      console.log("\nSigning cancelled.");
      process.exit(0);
    }
  }

  // Sign the message
  console.log("\nSigning...\n");
  const signature = signWithIdentity(message);
  const encodedSignature = encodeSignature(signature);
  const publicKey = identityPublicKeyHex();

  // Output results with clear headers
  console.log("=".repeat(70));
  console.log("SIGNATURE");
  console.log("=".repeat(70));
  console.log(encodedSignature);
  console.log("=".repeat(70));
  console.log();
  console.log("=".repeat(70));
  console.log("PUBLIC KEY (IDENTITY)");
  console.log("=".repeat(70));
  console.log(publicKey);
  console.log("=".repeat(70));
  console.log();
  console.log(
    "✓ Copy the signature above and paste it into your application."
  );
}

// Runner
if (require.main === module) {
  const args = process.argv.slice(2);

  if (args[0] === "sign") {
    const skipConfirmation = args.includes("--yes");
    runSignCommand(skipConfirmation).catch((err) => {
      console.error("\nError:", err.message);
      process.exit(1);
    });
  } else {
    // Default demo behavior (unchanged)
    const message = "login challenge: " + new Date().toISOString();

    const pub = identityPublicKeyHex();
    const sig = signWithIdentity(message);
    const ok = verifyWithIdentity(message, sig);

    console.log("Identity public key:", pub.slice(0, 24) + "...");
    console.log("Signature length:", sig.length, "bytes");
    console.log("Signature ok:", ok);
  }
}