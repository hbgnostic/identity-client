# BSV Identity Client Technical Specification

**Version:** 1.1  
**Last Updated:** 2025-12-25  
**Compatibility:** @bsv/sdk ^1.9.29

---

## Overview

The BSV Identity Client is a command-line educational tool that demonstrates cryptographic challenge-response authentication using Bitcoin SV (BSV). It uses BRC-77 signed messages to prove control of a private key without requiring on-chain transactions.

**Purpose**: Educational demonstration for developers learning about:

- Challenge-response authentication
- Proof of private-key control
- BRC-77 signed message format

**What "authentication" means here**: Proving control of a private key by signing a fresh, application-generated challenge. The application verifies the signature to confirm the user controls the corresponding private key. This is proof of key control, nothing more.

> ⚠️ **Status**: Educational only — not production-ready. Seed storage is unencrypted.

---

## What BRC-77 Is (and Is Not)

BRC-77 defines a **self-contained signed message format**. It specifies how a message, signature, and public key are packaged together so that anyone can verify the signature without needing external information.

### BRC-77 Defines

- A binary wire format for signed messages
- How the public key, signature, and message are structured
- How to verify a signed message

### BRC-77 Does NOT Define

- Key generation or key derivation
- Seed handling or storage
- Authentication flows or challenge generation
- Transport encoding (base64, hex, etc.)

> BRC-77 is a **message format specification**. Everything else in this demo — key derivation, seed files, CLI commands, base64 encoding — are implementation choices made for this educational tool, not BRC-77 requirements.

---

## What This Demo Is NOT

This demonstration is intentionally limited in scope. It proves cryptographic key control only.

**Out of Scope**:

- **User Accounts**: No username, email, or persistent user records
- **Identity Verification**: No proof of legal identity or real-world person
- **Authorization**: No permissions, roles, or access control
- **Payments**: No bitcoin transfers, no on-chain activity

These are higher-level concerns that can be layered on top of cryptographic authentication. This tool demonstrates the foundational primitive only.

---

## Architecture: No Server-Side Authentication Secrets

This authentication model differs structurally from traditional login systems.

### What the Application Does NOT Store

- **No passwords**: Users do not create or provide passwords
- **No password hashes**: Nothing to hash and store
- **No shared secrets**: No pre-shared keys or recovery codes

### How Authentication Works

1. Application generates a fresh challenge (nonce)
2. User signs the challenge with their private key (client-side)
3. User returns the signed message to the application
4. Application verifies the signature
5. If valid, the user has proven control of that private key

> **Key point**: The private key never leaves the user's identity client. The application never receives or stores it. The application only verifies signatures.

### Security Consideration: Binding to Expected Identity

Because BRC-77 messages are self-contained, verification confirms "this is a valid signature" but not "this is from the user I expected." For stronger security, applications should:

1. Have users register their public key in advance
2. After verification, check that the public key in the signed message matches the registered key

This demo does not implement pre-registration — it accepts any valid signature. Production systems should bind authentication to a known identity.

---

## Authentication Flow

```
┌──────────────┐                      ┌──────────────────┐
│  Application │                      │ Identity Client  │
└──────┬───────┘                      └────────┬─────────┘
       │                                       │
       │  1. Generate challenge                │
       │     "Sign in: [timestamp]"            │
       ├───────────────────────────────────────▶
       │                                       │
       │  2. User signs challenge              │
       │                                       │
       │  3. Return signed message             │
       ◀───────────────────────────────────────┤
       │                                       │
       │  4. Verify signature                  │
       │     (optionally check public key      │
       │      matches expected identity)       │
       │                                       │
       │  5. Authentication complete           │
       │     (user proved key control)         │
       │                                       │
```

The signed message contains everything needed for verification: the public key, the signature, and the original message. The verifier does not need any external information.

---

## BRC-77 Wire Format

BRC-77 defines a binary structure:

| Offset | Length   | Field      | Description                          |
|--------|----------|------------|--------------------------------------|
| 0      | 4        | Version    | Protocol version (0x42423737 = "BB77") |
| 4      | 33       | Public Key | Compressed SEC1 public key           |
| 37     | variable | Signature  | DER-encoded ECDSA signature          |
| ...    | variable | Message    | Original message (UTF-8 bytes)       |

> **Implementation Note: Base64 Encoding**
>
> This demo uses base64 encoding for copy/paste convenience. Base64 is **not part of BRC-77** — it's a transport choice. The actual BRC-77 format is binary. Other implementations might use hex, raw bytes, or any other encoding suitable for their transport.

### Verification

```typescript
import { SignedMessage } from '@bsv/sdk';

// Parse and verify
const signedMessage = SignedMessage.fromBinary(bytes);
signedMessage.verify();  // throws on failure

// Extract data
const publicKey = signedMessage.signer;
const message = signedMessage.message;
```

---

## Identity Client Implementation Details

> **Implementation-Specific**
>
> The following are design decisions made for this demo. They are **not BRC-77 requirements**. Other identity clients could make entirely different choices.

### Key Derivation

This demo derives a private key from a stored seed using HMAC-SHA256:

```
Input:  32-byte seed (from seed.bin)
Label:  "IDENTITY_KEY_V1" (UTF-8)
Output: HMAC-SHA256(seed, label) → 32-byte private key
```

This approach is deterministic (same seed always produces same key) and allows for future derivation of additional keys using different labels.

### Seed Storage

The seed is stored as a plain 32-byte file (`seed.bin`). This is intentionally simple for educational clarity. Production systems would encrypt the seed.

### CLI Commands

```bash
# Initialize new identity (creates seed.bin)
npx ts-node identity-client.ts init

# Show public key
npx ts-node identity-client.ts pubkey

# Sign a challenge message
npx ts-node identity-client.ts sign "Sign in: 2025-12-24T12:34:56Z"
```

The `sign` command outputs the signed message in base64 for easy copy/paste.

---

## Application Integration Example

```typescript
import { SignedMessage } from '@bsv/sdk';

function verifyAuth(
  signedMessageBase64: string,
  expectedChallenge: string,
  expectedPublicKey?: string  // optional: for stronger binding
): string {
  // Decode from base64 (demo transport choice)
  const bytes = Buffer.from(signedMessageBase64, 'base64');
  
  // Parse BRC-77 message
  const signedMessage = SignedMessage.fromBinary(bytes);
  
  // Verify signature
  signedMessage.verify();
  
  // Check challenge matches
  if (signedMessage.message !== expectedChallenge) {
    throw new Error('Challenge mismatch');
  }
  
  // Optional: verify it's from expected identity
  if (expectedPublicKey && signedMessage.signer.toString() !== expectedPublicKey) {
    throw new Error('Public key mismatch');
  }
  
  // Return the public key (for session/account association)
  return signedMessage.signer.toString();
}
```

---

## Challenge Best Practices

Applications should generate challenges that are:

- **Unique**: Include timestamp or random value
- **Time-bound**: Short expiration window (e.g., 5 minutes)
- **Scoped**: Include application identifier to prevent cross-site use

Example challenge format:

```
Sign in to MyApp
Timestamp: 2025-12-24T12:34:56Z
Nonce: 8f4a2c1b-9e3d-4a6f-b8c2-1d5e7f9a3b4c
```

---

## References

### Standards

- **BRC-77**: Message Signature Creation and Verification
- **secp256k1**: The elliptic curve used (same as Bitcoin)

### Documentation

- [BSV SDK Documentation](https://docs.bsvblockchain.org/)
- [BRC Specifications](https://brc.dev/)

---

## License

ISC
