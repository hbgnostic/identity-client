# What This Demo Shows (In Plain English)

This project shows a simple but important idea:

**An app can let you sign in without storing your password or login information.**

Instead of creating an account and giving the app your details, you prove
you control a cryptographic key by signing a message.

---

## The Big Idea

Most apps work like this:
- You create an account
- The app stores your login information
- You trust the app to protect it

This demo shows a different model:
- The app does NOT store your password
- The app does NOT store your login details
- You prove access each time by signing a message locally

The app only checks the proof. It doesn't keep your information.

---

## What Actually Happens

### 1. You click "Sign in"
The app creates a short message that says, essentially:
"I want to sign in right now."

This message is unique every time.

---

### 2. You sign the message locally
You copy that message into a small identity program
that runs on your own computer.

That program:
- holds your private key
- shows you exactly what you are signing
- creates a signature

Your private key never leaves your computer.

---

### 3. You paste the signature back into the app
The app checks:
- Was this message signed correctly?
- Does the signature match the message?

If it does, you're signed in.

If anything was changed, it fails.

---

## What This Proves

This proves:
- You control a cryptographic key
- You are responding live to the app (not replaying an old signature)
- If the app recorded your public key previously, it can verify you're the same entity

This is called **authentication**, in the cryptographic sense: proving you control what you claim to control.

---

## What This Does NOT Do

This demo does NOT:
- identify who you are in the real world
- store your personal data
- prove your age
- prove you are human
- charge you money

Those are separate layers that can be added later. This demo shows the foundational primitive only.

---

## Why This Is Different

Because the app doesn't store your login information:
- there's no password database to steal
- there's nothing to reset or recover
- there's less data to leak

Over time, this same idea can also reduce how much user data
apps need to store at all. They can ask for proof instead
of collecting information.

That larger idea is outside this demo,
but this is the foundation it starts from.

---

## One-Sentence Summary

**This demo shows how an app can authenticate you by verifying a signed message,
without storing your password or login details.**
