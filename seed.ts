import crypto from "crypto";
import fs from "fs";
import path from "path";

// Where we store the seed (for learning only)
// In real systems this should be encrypted
const SEED_PATH = path.join(__dirname, "seed.bin");

/**
 * Generate a new seed using OS-level cryptographic randomness
 */
export function generateSeed(): Buffer {
  // 32 bytes = 256 bits of entropy (standard, strong)
  return crypto.randomBytes(32);
}

/**
 * Load existing seed or create a new one
 */
export function loadOrCreateSeed(): Buffer {
  if (fs.existsSync(SEED_PATH)) {
    return fs.readFileSync(SEED_PATH);
  }

  const seed = generateSeed();
  fs.writeFileSync(SEED_PATH, seed);
  return seed;
}

/**
 * Utility: hash the seed (for logging / debugging only)
 * Never log the raw seed
 */
export function seedFingerprint(seed: Buffer): string {
  return crypto
    .createHash("sha256")
    .update(seed)
    .digest("hex")
    .slice(0, 16);
}
/* ============================
   Runner (this is the key part)
   ============================ */

if (require.main === module) {
  const seed = loadOrCreateSeed();
  console.log("Seed loaded.");
  console.log("Seed fingerprint:", seedFingerprint(seed));
}