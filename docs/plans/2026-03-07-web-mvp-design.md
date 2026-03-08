# Standalone Web MVP — Design

**Date:** 2026-03-07

---

## Architecture

Monorepo (pnpm + Turborepo):

```
standalone/
  ├── packages/core/          <- business logic, zero platform deps
  │     └── src/
  │           ├── wallet.ts        — createWallet, importWallet
  │           ├── crypto.ts        — AES-256-GCM encrypt/decrypt
  │           ├── balance.ts       — getBalances via RPC
  │           ├── transfer.ts      — seal, encode/decode phw_ codes
  │           └── types.ts         — all types
  │
  ├── apps/web/               <- Next.js + Tailwind + shadcn/ui
  │     └── src/
  │           ├── app/             — pages (App Router)
  │           ├── components/      — UI components
  │           └── lib/storage.ts   — localStorage + master password
  │
  ├── pnpm-workspace.yaml
  └── turbo.json
```

- Core: pure TypeScript + ethers.js + Web Crypto API. No platform deps.
- Apps inject SecureStorage via DI.
- Network: Sepolia testnet for dev. Config supports adding mainnet chains later.

---

## Storage

Single encrypted blob in localStorage:

- `standalone_vault` — AES-256-GCM encrypted JSON blob
- `standalone_salt` — PBKDF2 salt (not secret)
- `standalone_check` — encrypted known string for password verification

Vault structure (decrypted):
```json
{
  "wallets": [
    {
      "id": "uuid",
      "address": "0x...",
      "privateKey": "0x...",
      "status": "active | pending-transfer | transferred",
      "createdAt": 1709827200
    }
  ]
}
```

Flow:
1. User enters master password -> PBKDF2 -> AES key
2. Decrypt blob -> vault in memory
3. All operations mutate vault in memory
4. After each change -> encrypt vault -> save to localStorage

Password check: encrypt a known string on first setup. On login, try to decrypt it. Failure = wrong password.

---

## Screens

1. **Setup / Unlock** — create master password (first time) or enter it (returning)
2. **Wallet List** — list of wallets with balances, "+ Create Wallet" button
3. **Wallet Detail** — address, balance, "Copy Address", "Transfer Wallet"
4. **Transfer (Seal)** — set password for recipient -> generate phw_ code -> "Copy Code"
5. **Pending Transfer** — wallet in pending state. "Cancel" and "Confirm & Burn"
6. **Import Wallet** — paste phw_ code + password -> import

Flow: Unlock -> Wallet List -> Create / Import -> Wallet Detail -> Transfer -> Burn

---

## Core API

### wallet.ts
- `createWallet()` -> `{ id, address, privateKey }`
- `getAddress(privateKey)` -> address

### crypto.ts
- `encrypt(data, password)` -> `{ encrypted, iv, salt }`
- `decrypt(encryptedData, password)` -> data
- Used for both master password (vault) and transfer codes (seal)

### transfer.ts
- `sealWallet(privateKey, password)` -> `phw_` code
- `openTransferCode(code, password)` -> privateKey
- `isValidTransferCode(code)` -> boolean

### balance.ts
- `getBalance(address, rpcUrl)` -> balance in ETH
- Chain config: `{ name, rpcUrl, symbol, decimals }`
- Sepolia: `https://eth-sepolia.g.alchemy.com/v2/<key>`

### types.ts
- `StandaloneWallet { id, address, status, createdAt }`
- `SecureStorage { save, read, delete }`
- `TransferPayload { version, encrypted, iv, salt }`
- `ChainConfig { name, rpcUrl, symbol, decimals }`

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Monorepo | pnpm + Turborepo |
| Language | TypeScript (strict) |
| Core | ethers.js + Web Crypto API |
| Web | Next.js + React |
| UI | Tailwind CSS + shadcn/ui |
| Storage | localStorage (encrypted with master password) |
| Encryption | AES-256-GCM + PBKDF2 (100k iterations, SHA-256) |
| Network | Sepolia testnet |
| RPC | Alchemy |
