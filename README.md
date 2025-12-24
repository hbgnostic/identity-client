# BSV Identity Client (Demo)

This repository contains a small, local identity client used to demonstrate
**signature-based authentication** using cryptographic keys.

The identity client allows a user to sign application-generated messages
to prove control of a private key — without passwords, accounts, or stored
login credentials.

This project is for learning and demonstration purposes only.

---

## What This Is

This identity client:

- runs locally in a terminal
- generates (or loads) a cryptographic seed
- derives a deterministic identity key
- signs messages provided by applications
- outputs a verifiable signature and public key

It is designed to be used alongside simple demo web apps
that request a signed message for authentication.

---

## What This Is NOT

This identity client is NOT:

- a wallet
- an account system
- an identity verification service
- proof of humanity or age
- production-ready software

It does not encrypt the seed or provide secure key storage.

---

## How Authentication Works (High Level)

1. An application generates a sign-in challenge message
2. You paste that message into this identity client
3. The client signs the message using a private key
4. You paste the signature back into the application
5. The application verifies the signature against the original message

The private key never leaves your computer.

---

## Running the Identity Client

### Prerequisites

You need:
- Node.js (v18+ recommended)
- npm

---

### Install Dependencies

Clone the repository and install dependencies:

```bash
npm install
```

---

### Generate Your Identity

On **first run**, the identity client will automatically:
1. Generate a cryptographic seed (32 random bytes)
2. Save it to `seed.bin` in the current directory
3. Derive your identity's public key

To view your public key:

```bash
npx ts-node identity.ts
```

This will:
- Create `seed.bin` if it doesn't exist (first time only)
- Display your identity's public key
- Show a demo signature

**Important**: Your identity is now tied to `seed.bin`. Keep it safe! Losing this file means losing your identity permanently.

---

### Sign a Message

When an application gives you a challenge message to sign:

```bash
npx ts-node identity.ts sign
```

Then:
1. Paste the challenge message
2. Type `END` on a new line
3. Confirm the message is correct
4. Copy the signature and public key
5. Paste them into the application

---

### Skip Confirmation (Advanced)

To skip the confirmation prompt:

```bash
npx ts-node identity.ts sign --yes
```

---

## Demo Applications

Try these live demos that use this identity client:

- **Substack Guide**: [https://hbgnostic.github.io/SubstackGuide-BSV/](https://hbgnostic.github.io/SubstackGuide-BSV/)
- **Birthday Countdown**: [https://hbgnostic.github.io/birthday-countdown-with-identity/](https://hbgnostic.github.io/birthday-countdown-with-identity/)

---

## Documentation

- **[PLAIN-ENGLISH.md](./PLAIN-ENGLISH.md)** - Simple explanation for non-technical users
- **[SPEC.md](./SPEC.md)** - Comprehensive technical specification

---

## Security Warnings

⚠️ **This is educational software. Do NOT use in production.**

- The seed is stored **unencrypted** in `seed.bin`
- The seed file is excluded from git (see `.gitignore`)
- Anyone with access to `seed.bin` can impersonate your identity
- Losing `seed.bin` means losing your identity permanently
- This tool is for learning and demonstration only

---

## How It Works (Technical)

This identity client implements:

- **BRC-77**: Message signature creation and verification
- **secp256k1**: The same elliptic curve used by Bitcoin/BSV
- **ECDSA**: Elliptic curve digital signature algorithm
- **Deterministic key derivation**: HMAC-SHA256 from seed

For full technical details, see [SPEC.md](./SPEC.md).

---

## License

ISC

---

## Questions or Issues?

This is an educational project. For questions about how it works,
see the documentation files or open an issue.
