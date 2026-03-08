# Standalone Web MVP — Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Build a working web app for anonymous crypto transfers via encrypted wallet keys.

**Architecture:** Monorepo with `packages/core` (pure business logic) and `apps/web` (Next.js + shadcn/ui). All crypto operations in core, web app is UI + localStorage storage layer.

**Tech Stack:** pnpm + Turborepo, TypeScript strict, ethers.js, Web Crypto API, Next.js, Tailwind CSS, shadcn/ui, vitest

---

### Task 1: Monorepo Scaffold

**Files:**
- Create: `package.json`
- Create: `pnpm-workspace.yaml`
- Create: `turbo.json`
- Create: `tsconfig.base.json`
- Create: `.gitignore`
- Create: `packages/core/package.json`
- Create: `packages/core/tsconfig.json`
- Create: `packages/core/src/index.ts`
- Create: `apps/web/package.json`
- Create: `apps/web/tsconfig.json`

**Step 1: Init git repo**

```bash
cd "/Users/daniillogachev/Ma project/Standalone"
git init
```

**Step 2: Create root config files**

`package.json`:
```json
{
  "name": "standalone",
  "private": true,
  "scripts": {
    "dev": "turbo dev",
    "build": "turbo build",
    "test": "turbo test",
    "lint": "turbo lint"
  },
  "devDependencies": {
    "turbo": "^2"
  }
}
```

`pnpm-workspace.yaml`:
```yaml
packages:
  - "packages/*"
  - "apps/*"
```

`turbo.json`:
```json
{
  "$schema": "https://turbo.build/schema.json",
  "tasks": {
    "build": {
      "dependsOn": ["^build"],
      "outputs": ["dist/**", ".next/**"]
    },
    "dev": {
      "persistent": true,
      "cache": false
    },
    "test": {
      "dependsOn": ["^build"]
    },
    "lint": {}
  }
}
```

`tsconfig.base.json`:
```json
{
  "compilerOptions": {
    "strict": true,
    "target": "ES2022",
    "module": "ESNext",
    "moduleResolution": "bundler",
    "esModuleInterop": true,
    "skipLibCheck": true,
    "forceConsistentCasingInFileNames": true,
    "resolveJsonModule": true,
    "declaration": true,
    "declarationMap": true,
    "sourceMap": true
  }
}
```

`.gitignore`:
```
node_modules
.next
dist
.turbo
.env
.env.local
```

**Step 3: Create core package**

`packages/core/package.json`:
```json
{
  "name": "@standalone/core",
  "version": "0.1.0",
  "private": true,
  "type": "module",
  "main": "./src/index.ts",
  "types": "./src/index.ts",
  "scripts": {
    "build": "tsc",
    "test": "vitest run",
    "test:watch": "vitest"
  },
  "dependencies": {
    "ethers": "^6"
  },
  "devDependencies": {
    "typescript": "^5",
    "vitest": "^3"
  }
}
```

`packages/core/tsconfig.json`:
```json
{
  "extends": "../../tsconfig.base.json",
  "compilerOptions": {
    "outDir": "./dist",
    "rootDir": "./src"
  },
  "include": ["src"]
}
```

`packages/core/src/index.ts`:
```typescript
export * from './types';
export * from './crypto';
export * from './wallet';
export * from './transfer';
export * from './balance';
```

**Step 4: Install dependencies**

```bash
cd "/Users/daniillogachev/Ma project/Standalone"
pnpm install
```

**Step 5: Verify structure**

```bash
ls packages/core/src/index.ts
```

**Step 6: Commit**

```bash
git add -A && git commit -m "chore: scaffold monorepo with core package"
```

---

### Task 2: Core — types.ts

**Files:**
- Create: `packages/core/src/types.ts`

**Step 1: Write types**

```typescript
export interface StandaloneWallet {
  id: string;
  address: string;
  privateKey: string;
  status: 'active' | 'pending-transfer';
  createdAt: number;
}

export interface EncryptedData {
  encrypted: string;
  iv: string;
  salt: string;
}

export interface TransferPayload {
  version: 1;
  encrypted: string;
  iv: string;
  salt: string;
}

export interface SecureStorage {
  save(key: string, value: string): Promise<void>;
  read(key: string): Promise<string | null>;
  delete(key: string): Promise<void>;
}

export interface ChainConfig {
  name: string;
  chainId: number;
  rpcUrl: string;
  symbol: string;
  decimals: number;
}

export interface ChainBalance {
  chain: string;
  symbol: string;
  balance: string;
}

export const TRANSFER_CODE_PREFIX = 'phw_';
```

**Step 2: Verify it compiles**

```bash
cd "/Users/daniillogachev/Ma project/Standalone"
npx tsc --noEmit -p packages/core/tsconfig.json
```

**Step 3: Commit**

```bash
git add packages/core/src/types.ts && git commit -m "feat(core): add type definitions"
```

---

### Task 3: Core — crypto.ts

**Files:**
- Create: `packages/core/src/crypto.ts`
- Create: `packages/core/src/__tests__/crypto.test.ts`

**Step 1: Write the failing test**

`packages/core/src/__tests__/crypto.test.ts`:
```typescript
import { describe, it, expect } from 'vitest';
import { encrypt, decrypt } from '../crypto';

describe('crypto', () => {
  it('encrypts and decrypts data', async () => {
    const data = '0xabcdef1234567890abcdef1234567890abcdef1234567890abcdef1234567890';
    const password = 'test-password-123';

    const encrypted = await encrypt(data, password);

    expect(encrypted.encrypted).toBeTruthy();
    expect(encrypted.iv).toBeTruthy();
    expect(encrypted.salt).toBeTruthy();

    const decrypted = await decrypt(encrypted, password);
    expect(decrypted).toBe(data);
  });

  it('fails with wrong password', async () => {
    const data = 'secret-key';
    const password = 'correct-password';

    const encrypted = await encrypt(data, password);

    await expect(decrypt(encrypted, 'wrong-password')).rejects.toThrow();
  });

  it('produces different output for same input', async () => {
    const data = 'same-data';
    const password = 'same-password';

    const encrypted1 = await encrypt(data, password);
    const encrypted2 = await encrypt(data, password);

    expect(encrypted1.encrypted).not.toBe(encrypted2.encrypted);
    expect(encrypted1.iv).not.toBe(encrypted2.iv);
    expect(encrypted1.salt).not.toBe(encrypted2.salt);
  });
});
```

**Step 2: Run test to verify it fails**

```bash
cd "/Users/daniillogachev/Ma project/Standalone/packages/core"
npx vitest run src/__tests__/crypto.test.ts
```
Expected: FAIL — module not found

**Step 3: Write implementation**

`packages/core/src/crypto.ts`:
```typescript
import type { EncryptedData } from './types';

function bufToHex(buffer: ArrayBuffer): string {
  return Array.from(new Uint8Array(buffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function hexToBuf(hex: string): Uint8Array {
  const bytes = new Uint8Array(hex.length / 2);
  for (let i = 0; i < hex.length; i += 2) {
    bytes[i / 2] = parseInt(hex.substring(i, i + 2), 16);
  }
  return bytes;
}

async function deriveKey(
  password: string,
  salt: Uint8Array,
  usage: KeyUsage[],
): Promise<CryptoKey> {
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(password),
    'PBKDF2',
    false,
    ['deriveKey'],
  );

  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt, iterations: 100_000, hash: 'SHA-256' },
    keyMaterial,
    { name: 'AES-GCM', length: 256 },
    false,
    usage,
  );
}

export async function encrypt(
  data: string,
  password: string,
): Promise<EncryptedData> {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await deriveKey(password, salt, ['encrypt']);

  const ciphertext = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    key,
    new TextEncoder().encode(data),
  );

  return {
    encrypted: bufToHex(ciphertext),
    iv: bufToHex(iv),
    salt: bufToHex(salt),
  };
}

export async function decrypt(
  encryptedData: EncryptedData,
  password: string,
): Promise<string> {
  const salt = hexToBuf(encryptedData.salt);
  const iv = hexToBuf(encryptedData.iv);
  const key = await deriveKey(password, salt, ['decrypt']);

  const plaintext = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv },
    key,
    hexToBuf(encryptedData.encrypted),
  );

  return new TextDecoder().decode(plaintext);
}
```

**Step 4: Run test to verify it passes**

```bash
cd "/Users/daniillogachev/Ma project/Standalone/packages/core"
npx vitest run src/__tests__/crypto.test.ts
```
Expected: 3 tests PASS

**Step 5: Commit**

```bash
git add packages/core/src/crypto.ts packages/core/src/__tests__/crypto.test.ts && git commit -m "feat(core): add AES-256-GCM encrypt/decrypt"
```

---

### Task 4: Core — wallet.ts

**Files:**
- Create: `packages/core/src/wallet.ts`
- Create: `packages/core/src/__tests__/wallet.test.ts`

**Step 1: Write the failing test**

`packages/core/src/__tests__/wallet.test.ts`:
```typescript
import { describe, it, expect } from 'vitest';
import { createWallet, getAddress } from '../wallet';

describe('wallet', () => {
  it('creates a wallet with id, address, and privateKey', () => {
    const wallet = createWallet();

    expect(wallet.id).toBeTruthy();
    expect(wallet.address).toMatch(/^0x[0-9a-fA-F]{40}$/);
    expect(wallet.privateKey).toMatch(/^0x[0-9a-fA-F]{64}$/);
  });

  it('creates unique wallets each time', () => {
    const w1 = createWallet();
    const w2 = createWallet();

    expect(w1.address).not.toBe(w2.address);
    expect(w1.privateKey).not.toBe(w2.privateKey);
    expect(w1.id).not.toBe(w2.id);
  });

  it('derives address from private key', () => {
    const wallet = createWallet();
    const address = getAddress(wallet.privateKey);

    expect(address).toBe(wallet.address);
  });
});
```

**Step 2: Run test to verify it fails**

```bash
cd "/Users/daniillogachev/Ma project/Standalone/packages/core"
npx vitest run src/__tests__/wallet.test.ts
```
Expected: FAIL

**Step 3: Write implementation**

`packages/core/src/wallet.ts`:
```typescript
import { Wallet } from 'ethers';

export interface CreateWalletResult {
  id: string;
  address: string;
  privateKey: string;
}

export function createWallet(): CreateWalletResult {
  const wallet = Wallet.createRandom();
  return {
    id: crypto.randomUUID(),
    address: wallet.address,
    privateKey: wallet.privateKey,
  };
}

export function getAddress(privateKey: string): string {
  const wallet = new Wallet(privateKey);
  return wallet.address;
}
```

**Step 4: Run test to verify it passes**

```bash
cd "/Users/daniillogachev/Ma project/Standalone/packages/core"
npx vitest run src/__tests__/wallet.test.ts
```
Expected: 3 tests PASS

**Step 5: Commit**

```bash
git add packages/core/src/wallet.ts packages/core/src/__tests__/wallet.test.ts && git commit -m "feat(core): add wallet creation and address derivation"
```

---

### Task 5: Core — transfer.ts

**Files:**
- Create: `packages/core/src/transfer.ts`
- Create: `packages/core/src/__tests__/transfer.test.ts`

**Step 1: Write the failing test**

`packages/core/src/__tests__/transfer.test.ts`:
```typescript
import { describe, it, expect } from 'vitest';
import { sealWallet, openTransferCode, isValidTransferCode } from '../transfer';

describe('transfer', () => {
  const fakePrivateKey = '0xabcdef1234567890abcdef1234567890abcdef1234567890abcdef1234567890';

  it('seals a wallet and opens the transfer code', async () => {
    const password = 'transfer-password';
    const code = await sealWallet(fakePrivateKey, password);

    expect(code).toMatch(/^phw_/);

    const recovered = await openTransferCode(code, password);
    expect(recovered).toBe(fakePrivateKey);
  });

  it('fails to open with wrong password', async () => {
    const code = await sealWallet(fakePrivateKey, 'correct');

    await expect(openTransferCode(code, 'wrong')).rejects.toThrow();
  });

  it('validates transfer code format', async () => {
    const code = await sealWallet(fakePrivateKey, 'pass');

    expect(isValidTransferCode(code)).toBe(true);
    expect(isValidTransferCode('not-a-code')).toBe(false);
    expect(isValidTransferCode('phw_invalid-base64!!')).toBe(false);
  });
});
```

**Step 2: Run test to verify it fails**

```bash
cd "/Users/daniillogachev/Ma project/Standalone/packages/core"
npx vitest run src/__tests__/transfer.test.ts
```
Expected: FAIL

**Step 3: Write implementation**

`packages/core/src/transfer.ts`:
```typescript
import { encrypt, decrypt } from './crypto';
import { TRANSFER_CODE_PREFIX } from './types';
import type { TransferPayload } from './types';

function toBase64Url(str: string): string {
  return btoa(str).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(b64: string): string {
  let str = b64.replace(/-/g, '+').replace(/_/g, '/');
  while (str.length % 4) str += '=';
  return atob(str);
}

export async function sealWallet(
  privateKey: string,
  password: string,
): Promise<string> {
  const encrypted = await encrypt(privateKey, password);

  const payload: TransferPayload = {
    version: 1,
    encrypted: encrypted.encrypted,
    iv: encrypted.iv,
    salt: encrypted.salt,
  };

  const json = JSON.stringify(payload);
  return TRANSFER_CODE_PREFIX + toBase64Url(json);
}

export async function openTransferCode(
  code: string,
  password: string,
): Promise<string> {
  if (!code.startsWith(TRANSFER_CODE_PREFIX)) {
    throw new Error('Invalid transfer code');
  }

  const b64 = code.slice(TRANSFER_CODE_PREFIX.length);
  const json = fromBase64Url(b64);
  const payload: TransferPayload = JSON.parse(json);

  if (payload.version !== 1) {
    throw new Error(`Unsupported transfer code version: ${payload.version}`);
  }

  return decrypt(
    { encrypted: payload.encrypted, iv: payload.iv, salt: payload.salt },
    password,
  );
}

export function isValidTransferCode(code: string): boolean {
  try {
    if (!code.startsWith(TRANSFER_CODE_PREFIX)) return false;
    const b64 = code.slice(TRANSFER_CODE_PREFIX.length);
    const json = fromBase64Url(b64);
    const payload = JSON.parse(json) as TransferPayload;
    return (
      payload.version === 1 &&
      typeof payload.encrypted === 'string' &&
      typeof payload.iv === 'string' &&
      typeof payload.salt === 'string'
    );
  } catch {
    return false;
  }
}
```

**Step 4: Run test to verify it passes**

```bash
cd "/Users/daniillogachev/Ma project/Standalone/packages/core"
npx vitest run src/__tests__/transfer.test.ts
```
Expected: 3 tests PASS

**Step 5: Commit**

```bash
git add packages/core/src/transfer.ts packages/core/src/__tests__/transfer.test.ts && git commit -m "feat(core): add seal/open transfer codes"
```

---

### Task 6: Core — balance.ts

**Files:**
- Create: `packages/core/src/balance.ts`

**Step 1: Write implementation**

No TDD here — balance queries are external RPC calls, we'll test manually.

`packages/core/src/balance.ts`:
```typescript
import { JsonRpcProvider, formatEther } from 'ethers';
import type { ChainConfig, ChainBalance } from './types';

export const CHAINS: ChainConfig[] = [
  {
    name: 'Sepolia',
    chainId: 11155111,
    rpcUrl: 'https://eth-sepolia.g.alchemy.com/v2/UrBsk4l8uqp1oQid2tGGtrcKXybIZqbR',
    symbol: 'ETH',
    decimals: 18,
  },
];

export async function getBalance(
  address: string,
  chain: ChainConfig,
): Promise<ChainBalance> {
  const provider = new JsonRpcProvider(chain.rpcUrl);
  const balance = await provider.getBalance(address);

  return {
    chain: chain.name,
    symbol: chain.symbol,
    balance: formatEther(balance),
  };
}

export async function getAllBalances(
  address: string,
): Promise<ChainBalance[]> {
  const results = await Promise.allSettled(
    CHAINS.map((chain) => getBalance(address, chain)),
  );

  return results
    .filter((r): r is PromiseFulfilledResult<ChainBalance> => r.status === 'fulfilled')
    .map((r) => r.value);
}
```

**Step 2: Verify it compiles**

```bash
cd "/Users/daniillogachev/Ma project/Standalone/packages/core"
npx tsc --noEmit
```

**Step 3: Commit**

```bash
git add packages/core/src/balance.ts && git commit -m "feat(core): add balance reading via RPC"
```

---

### Task 7: Core — verify all exports

**Step 1: Run all core tests**

```bash
cd "/Users/daniillogachev/Ma project/Standalone/packages/core"
npx vitest run
```
Expected: All tests PASS

**Step 2: Verify index.ts compiles**

```bash
npx tsc --noEmit
```

**Step 3: Commit if needed**

---

### Task 8: Web App — Next.js Scaffold

**Files:**
- Create: `apps/web/` via `create-next-app`

**Step 1: Create Next.js app**

```bash
cd "/Users/daniillogachev/Ma project/Standalone"
pnpm create next-app apps/web --typescript --tailwind --eslint --app --src-dir --no-import-alias --use-pnpm
```

**Step 2: Add @standalone/core dependency**

Add to `apps/web/package.json` dependencies:
```json
"@standalone/core": "workspace:*"
```

**Step 3: Install**

```bash
pnpm install
```

**Step 4: Init shadcn/ui**

```bash
cd "/Users/daniillogachev/Ma project/Standalone/apps/web"
pnpm dlx shadcn@latest init -d
```

**Step 5: Add shadcn components we need**

```bash
pnpm dlx shadcn@latest add button card input label dialog alert
```

**Step 6: Verify dev server starts**

```bash
cd "/Users/daniillogachev/Ma project/Standalone/apps/web"
pnpm dev &
sleep 5 && curl -s -o /dev/null -w "%{http_code}" http://localhost:3000
kill %1
```
Expected: 200

**Step 7: Commit**

```bash
cd "/Users/daniillogachev/Ma project/Standalone"
git add -A && git commit -m "feat(web): scaffold Next.js app with shadcn/ui"
```

---

### Task 9: Web — Vault Storage Layer

**Files:**
- Create: `apps/web/src/lib/vault.ts`

**Step 1: Write vault implementation**

`apps/web/src/lib/vault.ts`:
```typescript
import { encrypt, decrypt } from '@standalone/core';
import type { StandaloneWallet } from '@standalone/core';

const VAULT_KEY = 'standalone_vault';
const SALT_KEY = 'standalone_salt';
const CHECK_KEY = 'standalone_check';
const CHECK_VALUE = 'standalone-password-check';

interface Vault {
  wallets: StandaloneWallet[];
}

let cachedVault: Vault | null = null;
let cachedPassword: string | null = null;

export function isVaultInitialized(): boolean {
  return localStorage.getItem(CHECK_KEY) !== null;
}

export async function initializeVault(password: string): Promise<void> {
  const checkEncrypted = await encrypt(CHECK_VALUE, password);
  localStorage.setItem(CHECK_KEY, JSON.stringify(checkEncrypted));
  localStorage.setItem(SALT_KEY, checkEncrypted.salt);

  const emptyVault: Vault = { wallets: [] };
  const vaultEncrypted = await encrypt(JSON.stringify(emptyVault), password);
  localStorage.setItem(VAULT_KEY, JSON.stringify(vaultEncrypted));

  cachedPassword = password;
  cachedVault = emptyVault;
}

export async function unlockVault(password: string): Promise<Vault> {
  const checkRaw = localStorage.getItem(CHECK_KEY);
  if (!checkRaw) throw new Error('Vault not initialized');

  try {
    const checkData = JSON.parse(checkRaw);
    const result = await decrypt(checkData, password);
    if (result !== CHECK_VALUE) throw new Error('Wrong password');
  } catch {
    throw new Error('Wrong password');
  }

  const vaultRaw = localStorage.getItem(VAULT_KEY);
  if (!vaultRaw) throw new Error('Vault data missing');

  const vaultData = JSON.parse(vaultRaw);
  const vaultJson = await decrypt(vaultData, password);
  const vault: Vault = JSON.parse(vaultJson);

  cachedPassword = password;
  cachedVault = vault;

  return vault;
}

export function getVault(): Vault {
  if (!cachedVault) throw new Error('Vault is locked');
  return cachedVault;
}

export async function saveVault(): Promise<void> {
  if (!cachedVault || !cachedPassword) throw new Error('Vault is locked');

  const vaultEncrypted = await encrypt(
    JSON.stringify(cachedVault),
    cachedPassword,
  );
  localStorage.setItem(VAULT_KEY, JSON.stringify(vaultEncrypted));
}

export function lockVault(): void {
  cachedVault = null;
  cachedPassword = null;
}
```

**Step 2: Commit**

```bash
git add apps/web/src/lib/vault.ts && git commit -m "feat(web): add encrypted vault storage layer"
```

---

### Task 10: Web — App State Context

**Files:**
- Create: `apps/web/src/lib/context.tsx`

**Step 1: Write context**

`apps/web/src/lib/context.tsx`:
```typescript
'use client';

import {
  createContext,
  useContext,
  useState,
  useCallback,
  type ReactNode,
} from 'react';
import type { StandaloneWallet } from '@standalone/core';
import {
  isVaultInitialized,
  initializeVault,
  unlockVault,
  getVault,
  saveVault,
  lockVault,
} from './vault';

interface AppState {
  isInitialized: boolean;
  isUnlocked: boolean;
  wallets: StandaloneWallet[];
  setup: (password: string) => Promise<void>;
  unlock: (password: string) => Promise<void>;
  lock: () => void;
  addWallet: (wallet: StandaloneWallet) => Promise<void>;
  updateWallet: (id: string, updates: Partial<StandaloneWallet>) => Promise<void>;
  removeWallet: (id: string) => Promise<void>;
  refreshWallets: () => void;
}

const AppContext = createContext<AppState | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [isUnlocked, setIsUnlocked] = useState(false);
  const [wallets, setWallets] = useState<StandaloneWallet[]>([]);

  const isInitialized = typeof window !== 'undefined' && isVaultInitialized();

  const setup = useCallback(async (password: string) => {
    await initializeVault(password);
    setIsUnlocked(true);
    setWallets([]);
  }, []);

  const unlock = useCallback(async (password: string) => {
    const vault = await unlockVault(password);
    setIsUnlocked(true);
    setWallets(vault.wallets);
  }, []);

  const lock = useCallback(() => {
    lockVault();
    setIsUnlocked(false);
    setWallets([]);
  }, []);

  const addWallet = useCallback(async (wallet: StandaloneWallet) => {
    const vault = getVault();
    vault.wallets.push(wallet);
    await saveVault();
    setWallets([...vault.wallets]);
  }, []);

  const updateWallet = useCallback(
    async (id: string, updates: Partial<StandaloneWallet>) => {
      const vault = getVault();
      const idx = vault.wallets.findIndex((w) => w.id === id);
      if (idx === -1) throw new Error('Wallet not found');
      vault.wallets[idx] = { ...vault.wallets[idx], ...updates };
      await saveVault();
      setWallets([...vault.wallets]);
    },
    [],
  );

  const removeWallet = useCallback(async (id: string) => {
    const vault = getVault();
    vault.wallets = vault.wallets.filter((w) => w.id !== id);
    await saveVault();
    setWallets([...vault.wallets]);
  }, []);

  const refreshWallets = useCallback(() => {
    const vault = getVault();
    setWallets([...vault.wallets]);
  }, []);

  return (
    <AppContext.Provider
      value={{
        isInitialized,
        isUnlocked,
        wallets,
        setup,
        unlock,
        lock,
        addWallet,
        updateWallet,
        removeWallet,
        refreshWallets,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp(): AppState {
  const context = useContext(AppContext);
  if (!context) throw new Error('useApp must be used within AppProvider');
  return context;
}
```

**Step 2: Commit**

```bash
git add apps/web/src/lib/context.tsx && git commit -m "feat(web): add app state context with vault integration"
```

---

### Task 11: Web — Unlock Screen

**Files:**
- Create: `apps/web/src/components/unlock-screen.tsx`
- Modify: `apps/web/src/app/layout.tsx` — wrap with AppProvider
- Modify: `apps/web/src/app/page.tsx` — main app shell

**Step 1: Write UnlockScreen component**

`apps/web/src/components/unlock-screen.tsx`:
```tsx
'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { useApp } from '@/lib/context';

export function UnlockScreen() {
  const { isInitialized, setup, unlock } = useApp();
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const isSetup = !isInitialized;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      if (isSetup) {
        if (password.length < 8) {
          setError('Password must be at least 8 characters');
          return;
        }
        if (password !== confirmPassword) {
          setError('Passwords do not match');
          return;
        }
        await setup(password);
      } else {
        await unlock(password);
      }
    } catch {
      setError('Wrong password');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle>{isSetup ? 'Create Master Password' : 'Unlock Standalone'}</CardTitle>
          <CardDescription>
            {isSetup
              ? 'This password encrypts all your wallet data. Do not forget it.'
              : 'Enter your master password to access your wallets.'}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password"
                autoFocus
              />
            </div>

            {isSetup && (
              <div className="space-y-2">
                <Label htmlFor="confirm">Confirm Password</Label>
                <Input
                  id="confirm"
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Confirm password"
                />
              </div>
            )}

            {error && <p className="text-sm text-destructive">{error}</p>}

            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? 'Please wait...' : isSetup ? 'Create Vault' : 'Unlock'}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
```

**Step 2: Update layout.tsx — wrap with AppProvider**

Replace body contents in `apps/web/src/app/layout.tsx`:
```tsx
import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import { AppProvider } from '@/lib/context';

const inter = Inter({ subsets: ['latin'] });

export const metadata: Metadata = {
  title: 'Standalone',
  description: 'Anonymous crypto transfers',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className={inter.className}>
        <AppProvider>{children}</AppProvider>
      </body>
    </html>
  );
}
```

**Step 3: Update page.tsx — main app shell**

Replace `apps/web/src/app/page.tsx`:
```tsx
'use client';

import { useApp } from '@/lib/context';
import { UnlockScreen } from '@/components/unlock-screen';

export default function Home() {
  const { isUnlocked } = useApp();

  if (!isUnlocked) return <UnlockScreen />;

  return (
    <div className="min-h-screen bg-background p-4">
      <h1 className="text-2xl font-bold">Wallets</h1>
      <p className="text-muted-foreground">Coming next...</p>
    </div>
  );
}
```

**Step 4: Verify it compiles and runs**

```bash
cd "/Users/daniillogachev/Ma project/Standalone/apps/web"
pnpm build
```

**Step 5: Commit**

```bash
cd "/Users/daniillogachev/Ma project/Standalone"
git add -A && git commit -m "feat(web): add unlock screen with master password"
```

---

### Task 12: Web — Wallet List Screen

**Files:**
- Create: `apps/web/src/components/wallet-list.tsx`
- Create: `apps/web/src/components/wallet-card.tsx`
- Create: `apps/web/src/components/create-wallet-button.tsx`
- Modify: `apps/web/src/app/page.tsx`

**Step 1: Write CreateWalletButton**

`apps/web/src/components/create-wallet-button.tsx`:
```tsx
'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { createWallet } from '@standalone/core';
import { useApp } from '@/lib/context';

export function CreateWalletButton() {
  const { addWallet } = useApp();
  const [loading, setLoading] = useState(false);

  const handleCreate = async () => {
    setLoading(true);
    try {
      const { id, address, privateKey } = createWallet();
      await addWallet({
        id,
        address,
        privateKey,
        status: 'active',
        createdAt: Date.now(),
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Button onClick={handleCreate} disabled={loading}>
      {loading ? 'Creating...' : '+ Create Wallet'}
    </Button>
  );
}
```

**Step 2: Write WalletCard**

`apps/web/src/components/wallet-card.tsx`:
```tsx
'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { getAllBalances } from '@standalone/core';
import type { StandaloneWallet, ChainBalance } from '@standalone/core';

interface WalletCardProps {
  wallet: StandaloneWallet;
  onSelect: (wallet: StandaloneWallet) => void;
}

export function WalletCard({ wallet, onSelect }: WalletCardProps) {
  const [balances, setBalances] = useState<ChainBalance[]>([]);

  useEffect(() => {
    getAllBalances(wallet.address).then(setBalances);
  }, [wallet.address]);

  const shortAddress = `${wallet.address.slice(0, 6)}...${wallet.address.slice(-4)}`;

  return (
    <Card
      className="cursor-pointer hover:border-primary transition-colors"
      onClick={() => onSelect(wallet)}
    >
      <CardHeader className="pb-2">
        <CardTitle className="text-base font-mono">{shortAddress}</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-1">
          {balances.map((b) => (
            <div key={b.chain} className="flex justify-between text-sm">
              <span className="text-muted-foreground">{b.chain}</span>
              <span>{parseFloat(b.balance).toFixed(4)} {b.symbol}</span>
            </div>
          ))}
          {balances.length === 0 && (
            <p className="text-sm text-muted-foreground">Loading balances...</p>
          )}
        </div>
        {wallet.status === 'pending-transfer' && (
          <div className="mt-2 text-xs text-orange-500 font-medium">
            Pending transfer
          </div>
        )}
      </CardContent>
    </Card>
  );
}
```

**Step 3: Write WalletList**

`apps/web/src/components/wallet-list.tsx`:
```tsx
'use client';

import { useState } from 'react';
import { useApp } from '@/lib/context';
import { WalletCard } from './wallet-card';
import { CreateWalletButton } from './create-wallet-button';
import { WalletDetail } from './wallet-detail';
import { ImportWallet } from './import-wallet';
import { Button } from '@/components/ui/button';
import type { StandaloneWallet } from '@standalone/core';

export function WalletList() {
  const { wallets, lock } = useApp();
  const [selected, setSelected] = useState<StandaloneWallet | null>(null);
  const [showImport, setShowImport] = useState(false);

  if (selected) {
    return <WalletDetail wallet={selected} onBack={() => setSelected(null)} />;
  }

  if (showImport) {
    return <ImportWallet onBack={() => setShowImport(false)} />;
  }

  return (
    <div className="min-h-screen bg-background p-4 max-w-lg mx-auto">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">Standalone</h1>
        <Button variant="ghost" size="sm" onClick={lock}>
          Lock
        </Button>
      </div>

      <div className="flex gap-2 mb-6">
        <CreateWalletButton />
        <Button variant="outline" onClick={() => setShowImport(true)}>
          Import Wallet
        </Button>
      </div>

      {wallets.length === 0 ? (
        <p className="text-muted-foreground text-center py-12">
          No wallets yet. Create one or import a transfer code.
        </p>
      ) : (
        <div className="space-y-3">
          {wallets.map((w) => (
            <WalletCard key={w.id} wallet={w} onSelect={setSelected} />
          ))}
        </div>
      )}
    </div>
  );
}
```

**Step 4: Update page.tsx**

```tsx
'use client';

import { useApp } from '@/lib/context';
import { UnlockScreen } from '@/components/unlock-screen';
import { WalletList } from '@/components/wallet-list';

export default function Home() {
  const { isUnlocked } = useApp();

  if (!isUnlocked) return <UnlockScreen />;

  return <WalletList />;
}
```

**Step 5: Commit**

```bash
cd "/Users/daniillogachev/Ma project/Standalone"
git add -A && git commit -m "feat(web): add wallet list with balance display"
```

---

### Task 13: Web — Wallet Detail Screen

**Files:**
- Create: `apps/web/src/components/wallet-detail.tsx`

**Step 1: Write WalletDetail**

`apps/web/src/components/wallet-detail.tsx`:
```tsx
'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { getAllBalances } from '@standalone/core';
import type { StandaloneWallet, ChainBalance } from '@standalone/core';
import { TransferWallet } from './transfer-wallet';

interface WalletDetailProps {
  wallet: StandaloneWallet;
  onBack: () => void;
}

export function WalletDetail({ wallet, onBack }: WalletDetailProps) {
  const [balances, setBalances] = useState<ChainBalance[]>([]);
  const [copied, setCopied] = useState(false);
  const [showTransfer, setShowTransfer] = useState(false);

  useEffect(() => {
    getAllBalances(wallet.address).then(setBalances);
  }, [wallet.address]);

  const copyAddress = async () => {
    await navigator.clipboard.writeText(wallet.address);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (showTransfer) {
    return <TransferWallet wallet={wallet} onBack={() => setShowTransfer(false)} />;
  }

  return (
    <div className="min-h-screen bg-background p-4 max-w-lg mx-auto">
      <Button variant="ghost" onClick={onBack} className="mb-4">
        Back
      </Button>

      <Card>
        <CardHeader>
          <CardTitle className="font-mono text-sm break-all">
            {wallet.address}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <Button variant="outline" className="w-full" onClick={copyAddress}>
            {copied ? 'Copied!' : 'Copy Address'}
          </Button>

          <div className="space-y-2">
            <h3 className="font-medium">Balances</h3>
            {balances.map((b) => (
              <div key={b.chain} className="flex justify-between">
                <span className="text-muted-foreground">{b.chain}</span>
                <span>{parseFloat(b.balance).toFixed(6)} {b.symbol}</span>
              </div>
            ))}
            {balances.length === 0 && (
              <p className="text-sm text-muted-foreground">Loading...</p>
            )}
          </div>

          {wallet.status === 'active' && (
            <Button className="w-full" onClick={() => setShowTransfer(true)}>
              Transfer Wallet
            </Button>
          )}

          {wallet.status === 'pending-transfer' && (
            <div className="text-sm text-orange-500 font-medium text-center">
              Transfer pending
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
```

**Step 2: Commit**

```bash
git add apps/web/src/components/wallet-detail.tsx && git commit -m "feat(web): add wallet detail screen"
```

---

### Task 14: Web — Transfer (Seal) Flow

**Files:**
- Create: `apps/web/src/components/transfer-wallet.tsx`

**Step 1: Write TransferWallet component**

`apps/web/src/components/transfer-wallet.tsx`:
```tsx
'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { sealWallet } from '@standalone/core';
import { useApp } from '@/lib/context';
import type { StandaloneWallet } from '@standalone/core';

interface TransferWalletProps {
  wallet: StandaloneWallet;
  onBack: () => void;
}

export function TransferWallet({ wallet, onBack }: TransferWalletProps) {
  const { updateWallet, removeWallet } = useApp();
  const [step, setStep] = useState<'password' | 'code' | 'burned'>('password');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSeal = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (password.length < 4) {
      setError('Password must be at least 4 characters');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    setLoading(true);
    try {
      const transferCode = await sealWallet(wallet.privateKey, password);
      setCode(transferCode);
      await updateWallet(wallet.id, { status: 'pending-transfer' });
      setStep('code');
    } catch {
      setError('Failed to generate transfer code');
    } finally {
      setLoading(false);
    }
  };

  const copyCode = async () => {
    await navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleBurn = async () => {
    await removeWallet(wallet.id);
    setStep('burned');
  };

  const handleCancel = async () => {
    await updateWallet(wallet.id, { status: 'active' });
    onBack();
  };

  if (step === 'burned') {
    return (
      <div className="min-h-screen bg-background p-4 max-w-lg mx-auto flex items-center justify-center">
        <Card className="w-full">
          <CardHeader>
            <CardTitle>Access Burned</CardTitle>
            <CardDescription>
              Your access to this wallet has been permanently removed.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button className="w-full" onClick={onBack}>
              Back to Wallets
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (step === 'code') {
    return (
      <div className="min-h-screen bg-background p-4 max-w-lg mx-auto">
        <Card>
          <CardHeader>
            <CardTitle>Transfer Code Ready</CardTitle>
            <CardDescription>
              Send this code via any messenger. Share the password separately.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="bg-muted p-3 rounded-md font-mono text-xs break-all">
              {code}
            </div>

            <Button className="w-full" onClick={copyCode}>
              {copied ? 'Copied!' : 'Copy Code'}
            </Button>

            <div className="flex gap-2">
              <Button variant="outline" className="flex-1" onClick={handleCancel}>
                Cancel Transfer
              </Button>
              <Button variant="destructive" className="flex-1" onClick={handleBurn}>
                Confirm & Burn
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background p-4 max-w-lg mx-auto">
      <Button variant="ghost" onClick={onBack} className="mb-4">
        Back
      </Button>

      <Card>
        <CardHeader>
          <CardTitle>Transfer Wallet</CardTitle>
          <CardDescription>
            Set a password for the recipient. They will need it to import the wallet.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSeal} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="transfer-password">Password for recipient</Label>
              <Input
                id="transfer-password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Set a password"
                autoFocus
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="transfer-confirm">Confirm password</Label>
              <Input
                id="transfer-confirm"
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Confirm password"
              />
            </div>

            {error && <p className="text-sm text-destructive">{error}</p>}

            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? 'Generating...' : 'Generate Transfer Code'}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
```

**Step 2: Commit**

```bash
git add apps/web/src/components/transfer-wallet.tsx && git commit -m "feat(web): add transfer (seal + burn) flow"
```

---

### Task 15: Web — Import Wallet Screen

**Files:**
- Create: `apps/web/src/components/import-wallet.tsx`

**Step 1: Write ImportWallet component**

`apps/web/src/components/import-wallet.tsx`:
```tsx
'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { openTransferCode, isValidTransferCode, getAddress } from '@standalone/core';
import { useApp } from '@/lib/context';

interface ImportWalletProps {
  onBack: () => void;
}

export function ImportWallet({ onBack }: ImportWalletProps) {
  const { addWallet } = useApp();
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  const handleImport = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!isValidTransferCode(code.trim())) {
      setError('Invalid transfer code. Must start with phw_');
      return;
    }

    setLoading(true);
    try {
      const privateKey = await openTransferCode(code.trim(), password);
      const address = getAddress(privateKey);

      await addWallet({
        id: crypto.randomUUID(),
        address,
        privateKey,
        status: 'active',
        createdAt: Date.now(),
      });

      setSuccess(true);
    } catch {
      setError('Failed to decrypt. Check your code and password.');
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <div className="min-h-screen bg-background p-4 max-w-lg mx-auto flex items-center justify-center">
        <Card className="w-full">
          <CardHeader>
            <CardTitle>Wallet Imported!</CardTitle>
            <CardDescription>
              You now have full control of all assets on all chains.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button className="w-full" onClick={onBack}>
              Back to Wallets
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background p-4 max-w-lg mx-auto">
      <Button variant="ghost" onClick={onBack} className="mb-4">
        Back
      </Button>

      <Card>
        <CardHeader>
          <CardTitle>Import Wallet</CardTitle>
          <CardDescription>
            Paste the transfer code and enter the password to import a wallet.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleImport} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="import-code">Transfer Code</Label>
              <Input
                id="import-code"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="phw_..."
                autoFocus
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="import-password">Password</Label>
              <Input
                id="import-password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password"
              />
            </div>

            {error && <p className="text-sm text-destructive">{error}</p>}

            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? 'Decrypting...' : 'Import'}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
```

**Step 2: Commit**

```bash
git add apps/web/src/components/import-wallet.tsx && git commit -m "feat(web): add import wallet screen"
```

---

### Task 16: Smoke Test — Full Flow

**Step 1: Run all core tests**

```bash
cd "/Users/daniillogachev/Ma project/Standalone/packages/core"
pnpm test
```
Expected: All pass

**Step 2: Build web app**

```bash
cd "/Users/daniillogachev/Ma project/Standalone/apps/web"
pnpm build
```
Expected: Build succeeds

**Step 3: Manual smoke test**

```bash
cd "/Users/daniillogachev/Ma project/Standalone/apps/web"
pnpm dev
```

Test in browser:
1. Open http://localhost:3000
2. Create master password -> vault initialized
3. Create wallet -> appears in list
4. Click wallet -> see address + balance loading
5. Copy address -> works
6. Transfer wallet -> set password -> get code -> copy code
7. Burn -> wallet removed
8. Import -> paste code + password -> wallet appears
9. Lock -> unlock with master password -> wallets still there

**Step 4: Final commit**

```bash
cd "/Users/daniillogachev/Ma project/Standalone"
git add -A && git commit -m "chore: complete web MVP smoke test"
```
