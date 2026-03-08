# Standalone — Project Context

## What Is Standalone

Standalone is an app for anonymous crypto transfers. Instead of sending tokens on-chain (visible, traceable), users transfer encrypted wallet keys off-chain (invisible, untraceable).

**Analogy:** Handing over a Ledger device from hand to hand. No blockchain transaction. Ownership changes invisibly.

**One sentence:** Create crypto wallets, fund them, transfer them as encrypted codes via any messenger.

---

## Core Concept

```
Traditional crypto transfer:
  Wallet A  --on-chain tx-->  Wallet B
  (visible, traceable, forever recorded)

Standalone transfer:
  User A  --encrypted code via Telegram-->  User B
  (invisible, no blockchain record, like passing cash)
```

The app does NOT send transactions. It creates wallets, shows balances (read-only), and transfers wallet keys. If a user wants to spend crypto, they import the key into MetaMask or any other wallet.

---

## How It Works

### Flow: CREATE → FUND → SEAL → HANDOFF → BURN

1. **CREATE** — App generates a new private key in background. User never sees seed phrase. Black box.
2. **FUND** — User funds the ledger anonymously via privacy pool (Railgun). Deposit from external wallet → pool → wait 1h+ → withdraw to ledger. On-chain link between source and ledger is broken.
3. **SEAL** — User sets a password. App encrypts the key → generates code: `phw_a8Kx9mQ2...zF4nB7`
4. **HANDOFF** — User copies code, sends via any messenger. Password shared separately.
5. **BURN** — After receiver confirms import, sender's key is destroyed. Irreversible.

### Receiving
1. Paste code into app
2. Enter password
3. Done — full control of all assets on all chains

---

## Architecture

### Monorepo Structure
```
standalone/
  ├── packages/
  │     └── core/              ← ALL business logic (zero platform deps)
  │           ├── wallet.ts         — create, import wallets
  │           ├── crypto.ts         — AES-256-GCM encrypt/decrypt
  │           ├── balance.ts        — read balances via RPC
  │           ├── transfer.ts       — seal, encode/decode phw_ codes
  │           ├── types.ts          — all TypeScript types
  │           └── privacy/          — anonymous funding via Railgun
  │                 ├── types.ts    — PrivacyProvider interface
  │                 ├── railgun.ts  — Railgun SDK adapter
  │                 └── index.ts    — export
  │
  ├── apps/
  │     ├── mobile/            ← React Native + Expo (planned)
  │     └── web/               ← Next.js + shadcn/ui
  │           ├── vault.ts     — encrypted localStorage
  │           ├── context.tsx  — AppProvider + useApp
  │           └── components/  — UI screens
  │
  ├── pnpm-workspace.yaml
  └── turbo.json
```

### Principle: Core Does Everything, Apps Just Render

| Goes to `packages/core` | Goes to `apps/*` |
|------------------------|------------------|
| Key generation | UI screens/pages |
| Encryption/decryption | Components (visual) |
| Code encoding/decoding | Secure storage (platform-specific) |
| Balance reading (RPC) | Clipboard (platform-specific) |
| All types and interfaces | Navigation |
| Validation | Styling |

**Core has ZERO platform dependencies.** Pure TypeScript + ethers.js + Web Crypto API.

### Dependency Injection
Core doesn't import platform code. Instead, apps inject platform-specific implementations:

```typescript
// Core defines the interface
interface SecureStorage {
  save(key: string, value: string): Promise<void>;
  read(key: string): Promise<string | null>;
  delete(key: string): Promise<void>;
}

// Mobile provides expo-secure-store implementation
// Web provides localStorage implementation
// Core doesn't care which one
```

---

## Technology Stack

| Layer | Technology |
|-------|-----------|
| Monorepo | pnpm + Turborepo |
| Language | TypeScript (strict) |
| Core logic | ethers.js + Web Crypto API |
| Mobile | Expo + React Native |
| Web | Next.js + React |
| Secure storage (mobile) | expo-secure-store |
| Secure storage (web) | localStorage (keys encrypted) |
| Backend | NONE |
| Database | NONE |
| Smart contracts | NONE |

### External Dependencies (runtime)
1. **ethers.js** — key generation + RPC balance queries
2. **Web Crypto API** — AES-256-GCM encryption (native, not a package)

That's it. Two dependencies for business logic.

---

## What Standalone Does NOT Do

- Does NOT send transactions (no gas needed)
- Does NOT swap tokens
- Does NOT store data on servers
- Does NOT know who users are
- Does NOT record transfers
- Does NOT mix funds on-chain
- Does NOT require KYC

The app is a tool — like a Ledger device. It creates wallets, encrypts keys, and destroys them.

---

## Security Model

### Encrypted Transfer (Two-Channel)
- Code sent via one messenger (e.g., Telegram)
- Password shared via different channel (e.g., voice call)
- Intercepting one channel = useless
- Both must be compromised simultaneously

### Key Lifecycle
```
CREATE  → key generated, encrypted with device key, saved to secure storage
ACTIVE  → key accessible only by app via secure storage
SEAL    → key decrypted, re-encrypted with transfer password, code generated
BURN    → key overwritten with random bytes, deleted from storage
IMPORT  → code decrypted with password, saved to new device's secure storage
```

### Never
- Never show seed phrase to user
- Never send keys to any server
- Never log key material
- Never store keys in plaintext

---

## Legal Position

1. **No financial transaction** — ledger transfer is off-chain, no tokens move
2. **Non-custodial** — app never holds funds, not a money transmitter
3. **Precedent** — Ledger, paper wallets, MetaMask key export are all legal
4. **Not Tornado Cash** — Railgun uses Private Proofs of Innocence (sanctioned addresses are blocked). Compliant privacy, not unregulated mixing

---

## Encrypted Code Format

```
phw_<base64url-encoded-payload>

Payload: {
  version: 1,
  encrypted: "<AES-256-GCM ciphertext>",
  iv: "<12 bytes hex>",
  salt: "<16 bytes hex>"
}
```

Prefix `phw_` allows the app to recognize Standalone transfer codes.

---

## Naming Conventions

| Element | Convention | Example |
|---------|-----------|---------|
| Files | kebab-case | `wallet-service.ts` |
| Components | PascalCase | `WalletCard.tsx` |
| Functions | camelCase | `createWallet()` |
| Constants | SCREAMING_SNAKE | `TRANSFER_CODE_PREFIX` |
| Types | PascalCase | `PhantomWallet` |

---

## Key Documents

- `docs/prd.md` — Product Requirements Document
- `docs/technical-design.md` — Technical Design
- `docs/project-context.md` — This file
- `docs/plans/2026-03-08-privacy-funding-design.md` — Anonymous funding design
- `docs/architecture-diagrams.md` — Mermaid diagrams
- `CLAUDE.md` — Development guidelines
