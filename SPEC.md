# BSV Identity Client - Technical Specification

## Overview

The BSV Identity Client is a command-line educational tool that demonstrates cryptographic challenge-response authentication using Bitcoin SV (BSV) standards. It implements BRC-77 (Message Signature Creation and Verification) to prove control of a private key without requiring on-chain transactions.

**Purpose**: Educational demonstration tool for developers learning about:
- Cryptographic challenge-response authentication
- Deterministic key derivation
- ECDSA signature creation and verification
- BRC-77 message signing format
- Proof of key control

**What is Authentication Here?**

Authentication in this context means **proving control of a private key** by signing a fresh, application-generated challenge message. The application verifies the signature to confirm the user controls the corresponding private key. This demonstrates proof of key ownership, nothing more.

**Status**: Development/Educational - Not production-ready (seed storage is unencrypted)

---

## What This Is NOT

This demonstration is intentionally limited in scope. It proves cryptographic key control only.

**Out of Scope** (not demonstrated, not implemented):
- **User Accounts**: No username, email, or persistent user records
- **Identity Verification**: No proof of legal identity, government ID, or real-world person
- **Proof of Humanity**: No captcha, biometrics, or anti-bot measures
- **Authorization**: No permissions, roles, or access control policies
- **Payments or Transactions**: No bitcoin transfers, no on-chain activity
- **KYC/AML Compliance**: No identity documents, no regulatory checks

**Why This Matters**:

These are all **higher-level concerns** that can be layered on top of cryptographic authentication. This tool demonstrates the foundational layer: proving you control a specific private key. Applications can build user accounts, identity verification, or authorization systems using this proof as a building block.

---

## Architectural Implication: No Server-Side Authentication Secrets

This authentication model has a structural implication for application architecture that differs from traditional login systems.

### What the Application Does NOT Store

In this model, the application **does not store user authentication data**. Specifically:

- **No passwords**: Users do not create or provide passwords
- **No password hashes**: The application does not hash and store passwords
- **No shared secrets**: No pre-shared keys, security questions, or recovery codes
- **No API tokens** (for authentication): No bearer tokens or API keys issued for login
- **No long-lived session secrets**: Authentication is challenge-based, not credential-based

### How Authentication Works Instead

Authentication is performed by **verifying a cryptographic proof** supplied by the user at sign-in time:

1. The application generates a fresh challenge (nonce)
2. The user signs the challenge with their private key (client-side)
3. The application verifies the signature cryptographically
4. If valid, the application has confirmed the user controls the private key

**Key architectural points**:
- The **private key never leaves the user's identity client**
- The application **never receives or stores the private key**
- The application **only verifies signatures** over challenges it generates
- The application **does not need a user authentication database** to verify sign-ins

### What This Means for Applications

Traditional authentication requires the application to:
- Store user login credentials (hashed passwords, etc.)
- Manage credential recovery flows
- Protect stored authentication data from breaches

Challenge-response authentication eliminates this requirement:
- No user login credentials to store
- No credential database to protect
- No password reset flows for authentication (though account recovery is separate)

**Important**: Applications may still maintain:
- User account records (profiles, preferences, data)
- Session management (after successful authentication)
- Authorization rules (what authenticated users can do)

This model changes **authentication** (proving who you are), not account management or authorization.

### Beyond This Demo (Out of Scope)

While this demonstration focuses on authentication only, the same cryptographic approach—requesting proofs instead of storing user data—can extend to other domains. Applications could later request selective proofs of age, location, credentials, or attributes without storing that information. Such systems are outside the scope of this educational tool but represent a logical extension of the separation-of-concerns principle demonstrated here.

---

## Architecture

### High-Level Flow

```
┌─────────────┐
│  seed.bin   │ (32 random bytes stored on disk)
└──────┬──────┘
       │
       ▼
┌─────────────────────────────────┐
│ HMAC-SHA256(seed, "IDENTITY_V1")│
└──────┬──────────────────────────┘
       │
       ▼
┌─────────────────┐
│  Private Key    │ (derived in memory, never stored)
│   (secp256k1)   │
└──────┬──────────┘
       │
       ▼
┌─────────────────┐
│  Public Key     │ (compressed, 33 bytes)
└─────────────────┘
```

### Authentication Flow

```
┌──────────────┐                      ┌──────────────────┐
│  Web App     │                      │ Identity Client  │
└──────┬───────┘                      └────────┬─────────┘
       │                                       │
       │  1. Generate nonce/challenge          │
       ├───────────────────────────────────────▶
       │     "Sign in: [timestamp]"            │
       │                                       │
       │  2. User copies challenge to CLI      │
       │                                       │
       │                               3. Create BRC-77 signed message
       │                                  (includes signature + metadata)
       │                                       │
       │  4. Return signed message (base64)    │
       ◀───────────────────────────────────────┤
       │     (self-contained: has public key,  │
       │      signature, and all metadata)     │
       │                                       │
       │  5. Verify signed message             │
       │     SignedMessage.verify()            │
       │     (extracts public key from message)│
       │                                       │
       │  6. Confirm proof of key control      │
       │     (user proved they own private key)│
       │                                       │
```

**Important**: The base64-encoded output contains EVERYTHING needed for verification. The identity client displays the public key separately for user convenience, but it's already embedded in bytes 4-36 of the signed message.

**What Happens in Step 6**:

The application has now confirmed that:
- The user controls the private key corresponding to the public key
- The challenge was signed correctly
- The signature is cryptographically valid

This is **proof of key control**, not proof of identity, authorization, or any other claim. What the application does with this proof (create a session, grant access, link to an account) is a separate, application-specific decision.

## Cryptographic Primitives

### Key Derivation

**Algorithm**: HMAC-SHA256

**Process**:
```
Input:  32-byte seed (from seed.bin)
Label:  "IDENTITY_KEY_V1" (UTF-8)
Output: HMAC-SHA256(seed, label) → 32 bytes
```

**Properties**:
- Deterministic: Same seed always produces same private key
- One-way: Cannot derive seed from private key
- Collision-resistant: Different labels produce different keys

**Note**: This implementation uses a simple static label. Advanced implementations (BRC-42/43) use hierarchical derivation with invoice numbers to generate unique keys per signature.

### Elliptic Curve

**Curve**: secp256k1 (same as Bitcoin/BSV)

**Parameters**:
- **Field**: Prime field p = 2^256 - 2^32 - 977
- **Equation**: y² = x³ + 7 (Koblitz curve)
- **Order**: n ≈ 2^256 (group order)
- **Generator Point**: G (standardized base point)

**Private Key**:
- Format: 32-byte integer (256 bits)
- Range: 1 ≤ key < n
- Storage: **Never stored** - regenerated from seed on demand

**Public Key**:
- Format: Compressed SEC format (33 bytes)
- Structure: [prefix byte: 0x02 or 0x03] + [x-coordinate: 32 bytes]
- Generation: Public = Private × G (elliptic curve point multiplication)

### Signature Algorithm

**Algorithm**: ECDSA (Elliptic Curve Digital Signature Algorithm)

**Process**:
1. Hash message: `h = SHA-256(message)`
2. Generate signature: `(r, s) = ECDSA_sign(h, privateKey)`
3. Encode as DER: ASN.1 encoding of (r, s)

**DER Encoding Structure**:
```
0x30 [total-length]       ← SEQUENCE marker
  0x02 [r-length] [r]     ← INTEGER r
  0x02 [s-length] [s]     ← INTEGER s
```

**Signature Size**: ~70-73 bytes (DER encoded)

**Properties**:
- Deterministic nonce generation (RFC 6979)
- Non-malleable
- Verifiable by anyone with public key

## BRC-77 Signed Message Format

### Overview

BRC-77 (Message Signature Creation and Verification) extends basic ECDSA signatures with metadata for self-contained verification.

**Terminology**:
- **Correct**: "BRC-77 signed message" or "signature package"
- **Technically**: The whole 140-byte structure
- **Colloquial**: Often called "signature" (though technically it includes more)
- **Not**: "Raw signature" (that would be just the DER bytes)

**What is "metadata"?**
Everything except the cryptographic signature itself (bytes 0-69):
- Version identifier (format marker)
- Signer's public key (who created it)
- Verifier ID (who can verify it)
- Key ID (derivation tracking)

The metadata makes the signed message **self-contained** - no external key lookup needed.

### Binary Structure

```
┌─────────────────────────────────────────────────┐
│ Version (4 bytes)           │ 0x42 0x42 0x33 0x01│
├─────────────────────────────────────────────────┤
│ Signer Public Key (33 bytes)│ Compressed secp256k1│
├─────────────────────────────────────────────────┤
│ Verifier ID (1 byte)        │ 0x00 (public)      │
├─────────────────────────────────────────────────┤
│ Key ID (32 bytes)           │ Unique identifier  │
├─────────────────────────────────────────────────┤
│ DER Signature (~70 bytes)   │ ECDSA (r, s)       │
└─────────────────────────────────────────────────┘

Total: ~140 bytes
```

### Field Descriptions

**1. Version (4 bytes)**
- Value: `0x42424331` ("BB3" in ASCII + 0x01)
- Purpose: Identifies BRC-77 format

**2. Signer ID / Public Key (33 bytes)**
- Compressed secp256k1 public key
- Starts with 0x02 or 0x03
- Allows signature verification without external key lookup

**3. Verifier ID (1 or 33 bytes)**
- `0x00`: Public signature (anyone can verify)
- `0x02/0x03 + 32 bytes`: Private signature (specific recipient only)
- This implementation uses public signatures

**4. Key ID (32 bytes)**
- Unique identifier for this signature
- Used for key derivation tracking (BRC-42/43)
- Generated by BSV SDK

**5. DER Signature (variable, ~70 bytes)**
- Standard ECDSA signature in DER format
- Contains (r, s) values
- Follows BRC-3 specification

### Encoding for Transport

The 140-byte binary signature is **base64 encoded** for easy copy/paste:

```
Binary: [66, 66, 51, 1, 3, 104, ...]  (140 bytes)
   ↓
Base64: QkIzAQNoHMqVr5jM7qonEugC... (187 characters)
```

**Important**: Base64 encoding is NOT part of BRC-77 spec - it's a transport convenience added by this implementation.

### BRC-77 Specification Compliance

**All binary structure fields above are defined by BRC-77**:
- Version marker (0x42424331)
- Signer public key inclusion
- Verifier ID field
- Key ID for derivation tracking
- DER-encoded ECDSA signature

This implementation uses the BSV SDK's `SignedMessage` class, which fully implements the BRC-77 specification.

### Why the CLI Shows Public Key Separately

The identity client outputs both the signed message AND the public key:

```
SIGNATURE
QkIzAQNoHMqVr5jM...  ← Contains public key in bytes 4-36

PUBLIC KEY (IDENTITY)
03681cca95af98cc...  ← Same public key, shown for convenience
```

**This is redundant but helpful**:
- ✓ The signed message is **self-contained** (includes everything)
- ✓ Applications can extract the public key from bytes 4-36
- ✓ Showing it separately helps users understand their identity
- ✓ Some apps might want to register the public key upfront

**For verification, apps only need the base64 signed message** - nothing else.

### Comparison with Transaction Signatures

| Aspect | Transaction Signature | BRC-77 Signed Message |
|--------|----------------------|-----------------------|
| **Size** | ~71 bytes | ~140 bytes |
| **Format** | DER + sighash flag | BRC-77 envelope + DER |
| **Metadata** | None | Includes public key, key ID |
| **Self-contained** | No (needs txid context) | Yes (includes all verification data) |
| **Use case** | Spending bitcoin | Off-chain authentication |

## File-by-File Breakdown

### seed.ts

**Purpose**: Master seed generation and management

**Functions**:

#### `generateSeed(): Buffer`
- Generates 32 bytes of cryptographically secure random data
- Uses Node.js `crypto.randomBytes()` (OS-level entropy)
- Returns: 32-byte Buffer

#### `loadOrCreateSeed(): Buffer`
- Checks if `seed.bin` exists in current directory
- If exists: loads and returns existing seed
- If not: generates new seed, saves to disk, returns it
- Returns: 32-byte Buffer

#### `seedFingerprint(seed: Buffer): string`
- Creates SHA-256 hash of seed
- Returns first 16 hex characters
- Purpose: Logging/debugging without exposing seed

**Storage**:
- File: `seed.bin` (in project directory)
- Size: 32 bytes
- Format: Raw binary
- **Security Warning**: Unencrypted - for educational use only

**Key Points**:
- Seed is the **root secret** - protect it carefully
- Same seed = same identity forever
- Losing seed = losing identity permanently
- For production: encrypt seed, use hardware security module, or key derivation from mnemonic

### identity.ts

**Purpose**: Identity key derivation, signing, and verification

**Constants**:

#### `IDENTITY_LABEL = "IDENTITY_KEY_V1"`
- Fixed label for key derivation
- Ensures this key is only used for identity purposes
- Changing label would generate different key from same seed

**Core Functions**:

#### `deriveIdentityPrivateKey(): PrivateKey`
```typescript
const seed = loadOrCreateSeed();
const keyBytes = crypto
  .createHmac("sha256", seed)
  .update(IDENTITY_LABEL, "utf8")
  .digest();
return PrivateKey.fromHex(keyBytes.toString("hex"));
```

**Process**:
1. Load seed from `seed.bin`
2. Compute: `HMAC-SHA256(seed, "IDENTITY_KEY_V1")`
3. Convert 32 bytes to secp256k1 private key
4. Validate: key < curve order (always true for HMAC output)

**Returns**: BSV SDK PrivateKey object (not stored, regenerated each use)

#### `identityPublicKeyHex(): string`
```typescript
return deriveIdentityPrivateKey().toPublicKey().toString();
```

**Returns**: Compressed public key as hex string (66 characters = 33 bytes)

Example: `03681cca95af98cceeaa2712e802744ae80fc7a85bd32c77ba18afff3dca4b3109`

#### `signWithIdentity(messageText: string): number[]`
```typescript
const priv = deriveIdentityPrivateKey();
const msgBytes = Utils.toArray(messageText, "utf8");
return SignedMessage.sign(msgBytes, priv);
```

**Process**:
1. Derive private key from seed
2. Convert message to UTF-8 byte array
3. Create BRC-77 signature using BSV SDK
4. Return raw signature bytes (140 bytes)

**Returns**: number[] array of bytes (BRC-77 format)

#### `verifyWithIdentity(messageText: string, signature: number[]): boolean`
```typescript
const msgBytes = Utils.toArray(messageText, "utf8");
return SignedMessage.verify(msgBytes, signature);
```

**Process**:
1. Convert message to UTF-8 byte array
2. Verify BRC-77 signature (extracts public key from signature)
3. Returns true if valid, false otherwise

**Note**: Doesn't require providing public key - BRC-77 includes it

**Utility Functions**:

#### `encodeSignature(sig: number[]): string`
- Converts byte array to base64 string
- Used for displaying signatures to users
- Base64 is copy/paste friendly (no binary corruption)

#### `decodeSignature(encoded: string): number[]`
- Converts base64 string back to byte array
- Used by applications to decode received signatures

**CLI Functions**:

#### `readMessageFromStdin(): Promise<string>`
- Reads multiline input from terminal
- User types message, then "END" on new line
- Returns complete message including newlines

#### `askConfirmation(question: string): Promise<boolean>`
- Prompts user for yes/no confirmation
- Returns true for "y" or "yes", false otherwise

#### `runSignCommand(skipConfirmation: boolean)`
Main signing workflow:
1. Prompt user to paste challenge message
2. Echo message back for confirmation
3. Ask user to confirm (unless `--yes` flag)
4. Sign the message
5. Display signature and public key

**CLI Usage**:

```bash
# Interactive signing
npx ts-node identity.ts sign

# Skip confirmation prompt
npx ts-node identity.ts sign --yes

# Demo mode (generates random challenge)
npx ts-node identity.ts
```

## Integration with Applications

### Application Requirements

Any application can use this identity client if it implements:

1. **Challenge Generation**: Create unique nonce/message
2. **BRC-77 Verification**: Use `@bsv/sdk` to verify signatures
3. **Message Format**: Exact text matching (whitespace sensitive)

### Verification Code Example

```typescript
import { SignedMessage, Utils } from '@bsv/sdk';

function verifyKeyControl(
  challengeMessage: string,
  signedMessageBase64: string,  // The BRC-77 signed message
  expectedPublicKey?: string    // Optional - can extract from signed message
): { valid: boolean; publicKey: string } {
  // Decode base64 to byte array
  const signedMessageBytes = Array.from(
    Buffer.from(signedMessageBase64, 'base64')
  );

  // Convert message to bytes
  const messageBytes = Utils.toArray(challengeMessage, 'utf8');

  // Verify BRC-77 signed message
  // This checks the signature AND extracts the public key automatically
  const isValid = SignedMessage.verify(messageBytes, signedMessageBytes);

  // Extract the public key from the signed message (bytes 4-36)
  const signerPubKey = Buffer.from(signedMessageBytes.slice(4, 37))
    .toString('hex');

  // Optional: Verify public key matches expected value
  if (expectedPublicKey && signerPubKey !== expectedPublicKey) {
    return { valid: false, publicKey: signerPubKey };
  }

  return { valid: isValid, publicKey: signerPubKey };
}
```

**Key Points**:
- This function verifies **proof of key control**, not identity or authorization
- You only need to pass the signed message (base64) - it contains everything
- The function returns the public key that signed the message
- Applications can use the public key to link to accounts, sessions, or other systems
- `SignedMessage.verify()` extracts the public key from bytes 4-36 automatically
- The signed message is self-contained and self-verifying

**What This Proves**:
- ✓ The signer controls the private key corresponding to the returned public key
- ✓ The challenge message was signed correctly
- ✗ Who the person is (identity verification is a separate concern)
- ✗ What they're allowed to do (authorization is a separate concern)

### Demo Applications

Two live demonstrations of this challenge-response authentication system:

**1. Substack Guide with BSV Identity**
- URL: https://hbgnostic.github.io/SubstackGuide-BSV/
- Use case: Newsletter access via key control

**2. Birthday Countdown with Identity**
- URL: https://hbgnostic.github.io/birthday-countdown-with-identity/
- Use case: Personalized application access

Both applications:
- Generate unique challenge messages
- Accept BRC-77 signed messages from this identity client
- Verify signed messages using `@bsv/sdk`
- Confirm proof of key control via the extracted public key
- Use the public key to enable application features (application-specific logic)

### Common Issues and Solutions

**Issue**: "Invalid signature" even with correct message

**Possible causes**:
1. Message formatting mismatch (extra whitespace, newlines)
2. Signed message not base64-decoded before verification
3. Using wrong verification method (not BRC-77 compatible)
4. Public key mismatch (if doing additional verification)

**Solution**:
- Use exact message text (copy/paste carefully)
- Ensure app base64-decodes the signed message before verification
- Use `SignedMessage.verify()` from `@bsv/sdk`
- Remember: public key is embedded, no need to provide it separately

**Issue**: "Invalid signature length. Expected 65 bytes, got 140."

**Cause**: Application expecting raw ECDSA signature (65 bytes compact format), not BRC-77 signed message format

**Solution**:
- Application must use BRC-77 verification, not raw ECDSA
- BRC-77 signed messages are ~140 bytes (includes metadata + signature)
- Raw ECDSA signatures are 65-70 bytes (signature only, no metadata)
- This identity client outputs BRC-77 format - apps must handle it correctly

## Security Considerations

### Educational Use Only

This implementation is designed for learning and demonstration:

**NOT Production-Ready**:
- ✗ Seed stored unencrypted on disk
- ✗ No key rotation mechanism
- ✗ Single static identity key (reused across signatures)
- ✗ No passphrase protection

**For Production Use, Add**:
- ✓ Encrypted seed storage (AES-256-GCM)
- ✓ Hardware security module (HSM) integration
- ✓ BIP-39 mnemonic seed phrases (12/24 words)
- ✓ Passphrase/PIN protection
- ✓ Key derivation per signature (BRC-42/43)
- ✓ Secure key deletion from memory

### Privacy Considerations

**Current Implementation**:
- Same public key for all signatures
- All signatures linkable to same identity
- No privacy between different applications

**BRC-42/43 Enhancement**:
```typescript
// Instead of static IDENTITY_LABEL
const label = `IDENTITY_V1_${invoiceNumber}`;
```

Benefits:
- Unique key pair per signature
- Signatures cannot be linked together
- Better privacy across applications
- Still deterministic and recoverable

### Threat Model

**Protected Against**:
- ✓ Signature forgery (ECDSA security)
- ✓ Message tampering (cryptographic binding)
- ✓ Replay attacks (if app validates nonce freshness)

**NOT Protected Against**:
- ✗ Seed theft (unencrypted storage)
- ✗ Man-in-the-middle (no transport security)
- ✗ Phishing (user must verify challenge source)
- ✗ Malware on client machine

## Technical Dependencies

### Required Packages

```json
{
  "dependencies": {
    "@bsv/sdk": "^1.9.29"
  },
  "devDependencies": {
    "@types/node": "^25.0.3",
    "ts-node": "^10.9.2",
    "typescript": "^5.9.3"
  }
}
```

### BSV SDK Components Used

- `PrivateKey`: secp256k1 private key management
- `PublicKey`: secp256k1 public key derivation
- `SignedMessage`: BRC-77 signature creation/verification
- `Utils`: Byte array conversion utilities

### Node.js Built-ins

- `crypto`: HMAC-SHA256, random number generation
- `fs`: File system operations (seed storage)
- `readline`: Terminal input handling

## Usage Guide

### Initial Setup

```bash
# Install dependencies
npm install

# Generate seed (first time only)
npx ts-node seed.ts

# View your public key
npx ts-node -e "import { identityPublicKeyHex } from './identity'; console.log(identityPublicKeyHex())"
```

### Signing Messages

**Interactive Mode**:
```bash
npx ts-node identity.ts sign
```

1. Paste challenge message from application
2. Type `END` on new line
3. Confirm message is correct
4. Copy signature and public key
5. Paste into application

**Auto-confirm Mode** (skip confirmation):
```bash
npx ts-node identity.ts sign --yes
```

### Demo Mode

```bash
npx ts-node identity.ts
```

Generates random challenge and signs it (self-verification test)

### Viewing Private Key

```bash
npx ts-node -e "
import { deriveIdentityPrivateKey } from './identity';
console.log('Private Key:', deriveIdentityPrivateKey().toHex());
"
```

**Warning**: Never share your private key!

### Backup and Recovery

**Backup**:
```bash
# Copy seed to safe location
cp seed.bin seed.backup.bin

# Or view as hex for paper backup
xxd -p seed.bin
```

**Recovery**:
```bash
# Restore from backup
cp seed.backup.bin seed.bin

# Or from hex
echo "YOUR_HEX_SEED" | xxd -r -p > seed.bin
```

## Advanced Topics

### Key Derivation Comparison

| Aspect | This Implementation | BRC-42/43 |
|--------|-------------------|-----------|
| **Formula** | `HMAC(seed, "IDENTITY_V1")` | `HMAC(seed, protocol + keyID + invoice)` |
| **Keys per seed** | 1 static key | Unlimited unique keys |
| **Privacy** | All signatures linked | Each signature unlinkable |
| **Complexity** | Simple | Requires invoice tracking |
| **Recovery** | Just need seed | Need seed + invoice numbers |

### Signature Format Comparison

| Format | Size | Self-Contained | Use Case |
|--------|------|----------------|----------|
| **Raw ECDSA** | ~70 bytes | No | Blockchain transactions |
| **Compact (65 byte)** | 65 bytes | Yes (with recovery) | Bitcoin signed messages (old) |
| **BRC-77** | ~140 bytes | Yes (full metadata) | Modern BSV authentication |

### Message Encoding

BRC-77 uses UTF-8 encoding. Be aware of encoding issues:

```typescript
// Correct
const msgBytes = Utils.toArray(message, 'utf8');

// Incorrect (will fail verification)
const msgBytes = Buffer.from(message, 'ascii');
const msgBytes = Buffer.from(message, 'base64');
```

Whitespace matters:
- `"hello"` ≠ `"hello "` ≠ `" hello"`
- `"line1\nline2"` ≠ `"line1\r\nline2"`

### Nonce Best Practices

Applications should generate nonces that are:

1. **Unique**: Include timestamp or random value
2. **Time-bound**: Include expiration
3. **Scoped**: Include application identifier
4. **One-time**: Reject reused nonces

Example:
```
Sign in to MyApp
Nonce: 8f4a2c1b-9e3d-4a6f-b8c2-1d5e7f9a3b4c
Timestamp: 2025-12-24T12:34:56Z
Expires: 2025-12-24T12:39:56Z
```

## Future Enhancements

Potential improvements for production use:

1. **BRC-42/43 Integration**: Hierarchical key derivation
2. **Hardware Wallet Support**: Ledger/Trezor integration
3. **Multi-signature**: Require multiple identities
4. **Encrypted Seed**: AES-256 with passphrase
5. **BIP-39 Mnemonics**: Human-readable seed backup
6. **Key Rotation**: Time-based or event-based rotation
7. **Audit Logging**: Track all signature operations
8. **Web Interface**: Browser-based signing (with warnings)

## References

### BRC Standards

- **BRC-3**: Digital Signature Format
- **BRC-42**: Key Derivation Scheme
- **BRC-43**: Invoice Numbers for Key Derivation
- **BRC-77**: Message Signature Creation and Verification

### Cryptographic Standards

- **secp256k1**: [SECG SEC 2 v2](http://www.secg.org/sec2-v2.pdf)
- **ECDSA**: [FIPS 186-4](https://nvlpubs.nist.gov/nistpubs/FIPS/NIST.FIPS.186-4.pdf)
- **HMAC**: [RFC 2104](https://tools.ietf.org/html/rfc2104)
- **DER Encoding**: [X.690](https://www.itu.int/rec/T-REC-X.690)

### BSV Documentation

- [BSV SDK Documentation](https://docs.bsvblockchain.org/)
- [BRC Specifications](https://brc.dev/)

## License

ISC

## Contributing

This is an educational project. Contributions welcome for:
- Documentation improvements
- Educational examples
- Security enhancements
- Test coverage

Not accepting:
- Features that reduce educational clarity
- Production-oriented complexity

## Support

For questions, issues, or demonstrations:
- GitHub Issues: [Create an issue]
- YouTube: [Link to demo video]
- Community: [BSV Discord/Slack]

---

**Document Version**: 1.0
**Last Updated**: 2025-12-24
**Compatibility**: @bsv/sdk ^1.9.29
