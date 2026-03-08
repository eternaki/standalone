# Standalone — Technical Design

**Date:** 2026-03-07
**Status:** Draft

---

## 1. Architecture

### Monorepo Structure

```
standalone/
  ├── packages/
  │     └── core/                         ← ALL business logic
  │           ├── src/
  │           │     ├── wallet.ts              — createWallet, getAddress
  │           │     ├── crypto.ts              — encrypt, decrypt (AES-256-GCM + PBKDF2)
  │           │     ├── balance.ts             — getBalance, getAllBalances (multi-chain RPC)
  │           │     ├── transfer.ts            — sealWallet, openTransferCode, isValidTransferCode
  │           │     ├── types.ts               — all types and interfaces
  │           │     └── privacy/               — anonymous funding
  │           │           ├── types.ts         — PrivacyProvider interface
  │           │           ├── railgun.ts       — Railgun SDK adapter
  │           │           └── index.ts         — export
  │           ├── package.json
  │           └── tsconfig.json
  │
  ├── apps/
  │     ├── mobile/                       ← Expo + React Native
  │     │     ├── app/                         — screens (Expo Router)
  │     │     ├── src/
  │     │     │     ├── components/             — UI components
  │     │     │     └── storage.ts              — expo-secure-store wrapper
  │     │     └── package.json
  │     │
  │     └── web/                          ← Next.js + shadcn/ui
  │           ├── src/
  │           │     ├── app/                    — pages (App Router)
  │           │     ├── components/             — UI components
  │           │     └── lib/
  │           │           ├── vault.ts          — encrypted localStorage layer
  │           │           ├── context.tsx        — AppProvider + useApp
  │           │           └── wagmi.ts          — MetaMask connector (planned)
  │           └── package.json
  │
  ├── pnpm-workspace.yaml
  ├── turbo.json
  └── package.json
```

### Dependency Rule

```
packages/core:   ZERO platform imports. Pure TypeScript + ethers.js + Web Crypto API.
apps/mobile:     imports from @standalone/core + platform-specific (expo-*)
apps/web:        imports from @standalone/core + platform-specific (next, browser APIs)
```

---

## 2. Core Package API

### wallet.ts

```typescript
import { Wallet } from 'ethers';

interface CreateWalletResult {
  id: string;
  address: string;
  privateKey: string;  // returned once, for storage layer to encrypt and save
}

function createWallet(): CreateWalletResult {
  const wallet = Wallet.createRandom();
  return {
    id: crypto.randomUUID(),
    address: wallet.address,
    privateKey: wallet.privateKey,
  };
}
```

### crypto.ts

```typescript
interface EncryptResult {
  encrypted: string;   // hex
  iv: string;          // hex, 12 bytes
  salt: string;        // hex, 16 bytes
}

async function encryptKey(privateKey: string, password: string): Promise<EncryptResult> {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(password),
    'PBKDF2',
    false,
    ['deriveKey']
  );
  const key = await crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt, iterations: 100000, hash: 'SHA-256' },
    keyMaterial,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt']
  );
  const ciphertext = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    key,
    new TextEncoder().encode(privateKey)
  );
  return {
    encrypted: bufToHex(ciphertext),
    iv: bufToHex(iv),
    salt: bufToHex(salt),
  };
}

async function decryptKey(encrypted: EncryptResult, password: string): Promise<string> {
  // reverse of encryptKey
}
```

### transfer.ts

```typescript
const TRANSFER_CODE_PREFIX = 'phw_';

interface TransferPayload {
  version: 1;
  encrypted: string;
  iv: string;
  salt: string;
}

function encodeTransferCode(payload: TransferPayload): string {
  const json = JSON.stringify(payload);
  const base64 = btoa(json);  // base64url in production
  return TRANSFER_CODE_PREFIX + base64;
}

function decodeTransferCode(code: string): TransferPayload {
  if (!code.startsWith(TRANSFER_CODE_PREFIX)) {
    throw new Error('Invalid transfer code');
  }
  const base64 = code.slice(TRANSFER_CODE_PREFIX.length);
  const json = atob(base64);
  return JSON.parse(json);
}

function isValidTransferCode(code: string): boolean {
  try {
    const payload = decodeTransferCode(code);
    return payload.version === 1
      && typeof payload.encrypted === 'string'
      && typeof payload.iv === 'string'
      && typeof payload.salt === 'string';
  } catch {
    return false;
  }
}
```

### balance.ts

```typescript
import { JsonRpcProvider, formatEther, formatUnits } from 'ethers';

interface ChainBalance {
  chain: string;
  native: string;       // ETH, MATIC, etc.
  nativeUsd: string;
  tokens: TokenBalance[];
}

interface TokenBalance {
  symbol: string;
  balance: string;
  usd: string;
}

async function getBalances(address: string): Promise<ChainBalance[]> {
  // Query multiple RPC providers in parallel
  // Read-only, no transactions
}
```

### types.ts

```typescript
interface StandaloneWallet {
  id: string;
  address: string;
  privateKey: string;
  createdAt: number;
  status: 'active' | 'pending-transfer';
}

interface SecureStorage {
  save(key: string, value: string): Promise<void>;
  read(key: string): Promise<string | null>;
  delete(key: string): Promise<void>;
}

interface TransferPayload {
  version: 1;
  encrypted: string;
  iv: string;
  salt: string;
}
```

---

## 3. Platform Storage Implementations

### Mobile (expo-secure-store)

```typescript
import * as SecureStore from 'expo-secure-store';
import type { SecureStorage } from '@standalone/core';

export const storage: SecureStorage = {
  save: (key, value) => SecureStore.setItemAsync(key, value),
  read: (key) => SecureStore.getItemAsync(key),
  delete: (key) => SecureStore.deleteItemAsync(key),
};
```

### Web (localStorage + encryption)

```typescript
import type { SecureStorage } from '@standalone/core';

export const storage: SecureStorage = {
  save: (key, value) => {
    localStorage.setItem(key, value);
    return Promise.resolve();
  },
  read: (key) => Promise.resolve(localStorage.getItem(key)),
  delete: (key) => {
    localStorage.removeItem(key);
    return Promise.resolve();
  },
};
```

---

## 4. Encrypted Code Format

```
phw_eyJ2ZXJzaW9uIjoxLCJlbmNyeXB0ZWQiOiI0YTdm...

Structure:
  "phw_"           → prefix, app recognizes as Standalone code
  base64url(JSON)  → TransferPayload
```

### Encryption Flow (Sender)

```
password (user input)
  + salt (16 random bytes)
  → PBKDF2 (100,000 iterations, SHA-256)
  → 256-bit AES key
  + iv (12 random bytes)
  + private_key (plaintext)
  → AES-256-GCM encrypt
  → ciphertext + auth tag
  → TransferPayload { version, encrypted, iv, salt }
  → JSON → base64url → "phw_" + encoded
```

### Decryption Flow (Receiver)

```
"phw_..." (pasted by user)
  → strip "phw_" prefix
  → base64url decode → JSON → TransferPayload
  + password (user input)
  + salt (from payload)
  → PBKDF2 (100,000 iterations, SHA-256)
  → 256-bit AES key
  + iv (from payload)
  + ciphertext (from payload)
  → AES-256-GCM decrypt
  → private_key
  → save to secure storage
```

---

## 5. Key Lifecycle

```
CREATE    → privateKey generated (Wallet.createRandom())
          → encrypted with device key
          → saved to SecureStorage

ACTIVE    → key in SecureStorage
          → accessible only via app
          → balance readable via RPC

SEAL      → key retrieved from SecureStorage
          → re-encrypted with transfer password (AES-256-GCM)
          → phw_ code generated
          → status: 'pending-transfer'

CANCEL    → status back to 'active'
          → generated code becomes invalid (key re-encrypted with new device key)

BURN      → key overwritten with random bytes in memory
          → deleted from SecureStorage
          → wallet removed from list
          → irreversible

IMPORT    → phw_ code decoded
          → decrypted with password
          → encrypted with new device key
          → saved to new device's SecureStorage
          → status: 'active'
```

---

## 6. Security

### Two-Channel Transfer
```
Channel 1 (Telegram):    phw_a8Kx9mQ2...zF4nB7
Channel 2 (voice call):  "the password is blue42"

Both must be compromised to steal funds.
```

### What We Never Do
- Show seed phrase or private key to user
- Send keys to any server
- Log key material
- Store keys in plaintext
- Keep key in memory longer than needed

### Burn Safety
- Overwrite key bytes with crypto.getRandomValues() before delete
- Clear all references in memory
- Remove wallet metadata from local storage

---

## 7. Technology Stack

| Component | Technology |
|-----------|-----------|
| Monorepo | pnpm + Turborepo |
| Language | TypeScript (strict mode) |
| Key generation | ethers.js `Wallet.createRandom()` |
| Encryption | Web Crypto API (AES-256-GCM) |
| Key derivation | PBKDF2 (100k iterations, SHA-256) |
| Encoding | base64url |
| Mobile | Expo SDK + React Native |
| Mobile storage | expo-secure-store |
| Mobile clipboard | expo-clipboard |
| Web | Next.js + React |
| Web storage | localStorage |
| Web clipboard | navigator.clipboard |
| Balance queries | ethers.js JsonRpcProvider (Alchemy/Infura) |
| Privacy pool | Railgun SDK (Ethereum, Arbitrum) |
| Wallet connection | wagmi + viem (MetaMask) |
| Backend | NONE |
| Database | NONE |

---

## 8. Privacy Funding (v2)

Anonymous ledger funding via Railgun privacy pool. See `docs/plans/2026-03-08-privacy-funding-design.md`.

- Chains: Ethereum mainnet, Arbitrum
- Abstract `PrivacyProvider` interface, Railgun as first adapter
- Vault stores `pendingOperations[]` with `railgunNote` (encrypted)
- Minimum 1 hour wait in pool before withdrawal
- MetaMask connected temporarily for deposit only

## 9. Future (Not in v2)

| Feature | Technical notes |
|---------|----------------|
| NFC transfer | react-native-nfc-manager, encode TransferPayload on NFC tag |
| QR transfer | QR code encoding of phw_ string |
| Token-specific balances | ERC-20 contract calls via ethers.js |
| Price feeds | CoinGecko or similar API for USD conversion |
| Mobile app | React Native + Expo, shared core package |
