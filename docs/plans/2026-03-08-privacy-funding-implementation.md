# Privacy Funding Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Add anonymous ledger funding via privacy pool (Railgun). Users deposit from MetaMask into a privacy pool, wait 1h+, then withdraw to their Standalone ledger with no on-chain link.

**Architecture:** Abstract `PrivacyProvider` interface in core, Railgun adapter as first implementation (stubbed for v1 — real SDK integration later). wagmi + viem for temporary MetaMask connection. Vault extended with `pendingOperations[]`. Three new UI screens: connect-wallet, fund-wallet, fund-status.

**Tech Stack:** ethers.js, Web Crypto API, wagmi v2, viem, @rainbow-me/rainbowkit (optional), Next.js, React 19, shadcn/ui

**Design doc:** `docs/plans/2026-03-08-privacy-funding-design.md`

---

### Task 1: Core Privacy Types

**Files:**
- Create: `packages/core/src/privacy/types.ts`

**Step 1: Create the privacy types file**

```typescript
// packages/core/src/privacy/types.ts

export type SupportedChain = 'ethereum' | 'arbitrum';

export type OperationStatus =
  | 'depositing'
  | 'shielded'
  | 'withdrawing'
  | 'complete'
  | 'failed';

export interface DepositParams {
  chain: SupportedChain;
  amount: string;
  token: string;
  fromAddress: string;
}

export interface DepositResult {
  operationId: string;
  txHash: string;
  railgunNote: string;
  depositedAt: number;
  minWithdrawAt: number;
}

export interface WithdrawParams {
  operationId: string;
  railgunNote: string;
  toAddress: string;
  chain: SupportedChain;
}

export interface WithdrawResult {
  txHash: string;
}

export interface PendingOperation {
  id: string;
  walletId: string;
  chain: SupportedChain;
  amount: string;
  token: string;
  status: OperationStatus;
  depositTxHash: string;
  railgunNote: string;
  depositedAt: number;
  minWithdrawAt: number;
}

export interface PrivacyProvider {
  init(chain: SupportedChain): Promise<void>;
  deposit(params: DepositParams): Promise<DepositResult>;
  withdraw(params: WithdrawParams): Promise<WithdrawResult>;
  getStatus(operationId: string): Promise<OperationStatus>;
}

export const PRIVACY_CHAINS: Record<SupportedChain, { name: string; chainId: number }> = {
  ethereum: { name: 'Ethereum', chainId: 1 },
  arbitrum: { name: 'Arbitrum', chainId: 42161 },
};

export const MIN_POOL_WAIT_MS = 60 * 60 * 1000; // 1 hour
```

**Step 2: Verify file compiles**

Run: `cd packages/core && npx tsc --noEmit`
Expected: No errors

**Step 3: Commit**

```bash
git add packages/core/src/privacy/types.ts
git commit -m "feat(core): add privacy provider types"
```

---

### Task 2: Stub Railgun Adapter

**Files:**
- Create: `packages/core/src/privacy/railgun.ts`

Real Railgun SDK integration is complex (ZK proofs, WASM, etc.). For v1, create a stub adapter that simulates the flow. The interface is correct — swap the implementation when integrating real SDK.

**Step 1: Create the stub adapter**

```typescript
// packages/core/src/privacy/railgun.ts

import type {
  PrivacyProvider,
  SupportedChain,
  DepositParams,
  DepositResult,
  WithdrawParams,
  WithdrawResult,
  OperationStatus,
  MIN_POOL_WAIT_MS,
} from './types';

export function createRailgunProvider(): PrivacyProvider {
  const operations = new Map<string, { status: OperationStatus; depositedAt: number }>();

  return {
    async init(_chain: SupportedChain): Promise<void> {
      // TODO: Initialize Railgun SDK, load proving keys, connect to chain
      // Real implementation: await initialize(...)
    },

    async deposit(params: DepositParams): Promise<DepositResult> {
      // TODO: Real implementation would:
      // 1. Generate Railgun shield transaction
      // 2. Return transaction data for user to sign via MetaMask
      // 3. Wait for transaction confirmation
      // 4. Return encrypted note

      const operationId = crypto.randomUUID();
      const now = Date.now();

      operations.set(operationId, { status: 'shielded', depositedAt: now });

      return {
        operationId,
        txHash: '0x' + 'stub'.repeat(16),
        railgunNote: 'stub_note_' + operationId,
        depositedAt: now,
        minWithdrawAt: now + 60 * 60 * 1000,
      };
    },

    async withdraw(_params: WithdrawParams): Promise<WithdrawResult> {
      // TODO: Real implementation would:
      // 1. Generate ZK proof of right to withdraw
      // 2. Generate unshield transaction
      // 3. Submit to Railgun relayer
      // 4. Wait for confirmation

      return {
        txHash: '0x' + 'stub'.repeat(16),
      };
    },

    async getStatus(operationId: string): Promise<OperationStatus> {
      const op = operations.get(operationId);
      if (!op) return 'failed';
      return op.status;
    },
  };
}
```

**Step 2: Verify file compiles**

Run: `cd packages/core && npx tsc --noEmit`
Expected: No errors

**Step 3: Commit**

```bash
git add packages/core/src/privacy/railgun.ts
git commit -m "feat(core): add stub Railgun privacy provider"
```

---

### Task 3: Privacy Barrel Export

**Files:**
- Create: `packages/core/src/privacy/index.ts`
- Modify: `packages/core/src/index.ts`

**Step 1: Create privacy barrel export**

```typescript
// packages/core/src/privacy/index.ts
export * from './types';
export { createRailgunProvider } from './railgun';
```

**Step 2: Add privacy export to core index**

Add this line to `packages/core/src/index.ts`:

```typescript
export * from './privacy';
```

**Step 3: Verify compilation**

Run: `cd packages/core && npx tsc --noEmit`
Expected: No errors

**Step 4: Commit**

```bash
git add packages/core/src/privacy/index.ts packages/core/src/index.ts
git commit -m "feat(core): export privacy module from core barrel"
```

---

### Task 4: Privacy Provider Tests

**Files:**
- Create: `packages/core/src/__tests__/privacy.test.ts`

**Step 1: Write tests for privacy types and stub provider**

```typescript
// packages/core/src/__tests__/privacy.test.ts
import { describe, it, expect } from 'vitest';
import {
  createRailgunProvider,
  PRIVACY_CHAINS,
  MIN_POOL_WAIT_MS,
} from '../privacy';
import type { PrivacyProvider, DepositParams } from '../privacy';

describe('privacy', () => {
  describe('PRIVACY_CHAINS', () => {
    it('has ethereum and arbitrum', () => {
      expect(PRIVACY_CHAINS.ethereum.chainId).toBe(1);
      expect(PRIVACY_CHAINS.arbitrum.chainId).toBe(42161);
    });
  });

  describe('MIN_POOL_WAIT_MS', () => {
    it('is 1 hour', () => {
      expect(MIN_POOL_WAIT_MS).toBe(3_600_000);
    });
  });

  describe('createRailgunProvider', () => {
    let provider: PrivacyProvider;

    beforeEach(() => {
      provider = createRailgunProvider();
    });

    it('initializes without error', async () => {
      await expect(provider.init('ethereum')).resolves.not.toThrow();
    });

    it('deposits and returns operation data', async () => {
      await provider.init('ethereum');

      const params: DepositParams = {
        chain: 'ethereum',
        amount: '1.0',
        token: 'ETH',
        fromAddress: '0x1234567890abcdef1234567890abcdef12345678',
      };

      const result = await provider.deposit(params);

      expect(result.operationId).toBeTruthy();
      expect(result.txHash).toBeTruthy();
      expect(result.railgunNote).toBeTruthy();
      expect(result.depositedAt).toBeGreaterThan(0);
      expect(result.minWithdrawAt).toBe(result.depositedAt + MIN_POOL_WAIT_MS);
    });

    it('withdraws and returns tx hash', async () => {
      await provider.init('arbitrum');

      const depositResult = await provider.deposit({
        chain: 'arbitrum',
        amount: '0.5',
        token: 'ETH',
        fromAddress: '0x1234567890abcdef1234567890abcdef12345678',
      });

      const withdrawResult = await provider.withdraw({
        operationId: depositResult.operationId,
        railgunNote: depositResult.railgunNote,
        toAddress: '0xabcdef1234567890abcdef1234567890abcdef12',
        chain: 'arbitrum',
      });

      expect(withdrawResult.txHash).toBeTruthy();
    });

    it('returns status for known operation', async () => {
      await provider.init('ethereum');

      const result = await provider.deposit({
        chain: 'ethereum',
        amount: '1.0',
        token: 'ETH',
        fromAddress: '0x1234567890abcdef1234567890abcdef12345678',
      });

      const status = await provider.getStatus(result.operationId);
      expect(status).toBe('shielded');
    });

    it('returns failed for unknown operation', async () => {
      const status = await provider.getStatus('nonexistent');
      expect(status).toBe('failed');
    });
  });
});
```

**Step 2: Run tests**

Run: `cd packages/core && pnpm test`
Expected: All privacy tests pass (5 new tests + 9 existing = 14 total)

**Step 3: Commit**

```bash
git add packages/core/src/__tests__/privacy.test.ts
git commit -m "test(core): add privacy provider tests"
```

---

### Task 5: Add Mainnet Chains to Balance Config

**Files:**
- Modify: `packages/core/src/balance.ts`

Currently `CHAINS` only has Sepolia. Add Ethereum mainnet and Arbitrum for production use.

**Step 1: Add mainnet chains**

Update `CHAINS` array in `packages/core/src/balance.ts` to:

```typescript
export const CHAINS: ChainConfig[] = [
  {
    name: 'Ethereum',
    chainId: 1,
    rpcUrl: 'https://eth-mainnet.g.alchemy.com/v2/UrBsk4l8uqp1oQid2tGGtrcKXybIZqbR',
    symbol: 'ETH',
    decimals: 18,
  },
  {
    name: 'Arbitrum',
    chainId: 42161,
    rpcUrl: 'https://arb-mainnet.g.alchemy.com/v2/UrBsk4l8uqp1oQid2tGGtrcKXybIZqbR',
    symbol: 'ETH',
    decimals: 18,
  },
  {
    name: 'Sepolia',
    chainId: 11155111,
    rpcUrl: 'https://eth-sepolia.g.alchemy.com/v2/UrBsk4l8uqp1oQid2tGGtrcKXybIZqbR',
    symbol: 'ETH',
    decimals: 18,
  },
];
```

**Step 2: Verify tests still pass**

Run: `cd packages/core && pnpm test`
Expected: All tests pass

**Step 3: Commit**

```bash
git add packages/core/src/balance.ts
git commit -m "feat(core): add Ethereum mainnet and Arbitrum chains"
```

---

### Task 6: Update Vault for Pending Operations

**Files:**
- Modify: `apps/web/src/lib/vault.ts`

**Step 1: Add `pendingOperations` to Vault interface and default**

Update the `Vault` interface in `vault.ts`:

```typescript
import type { StandaloneWallet } from '@standalone/core';
import type { PendingOperation } from '@standalone/core';

interface Vault {
  wallets: StandaloneWallet[];
  pendingOperations: PendingOperation[];
}
```

Update `initializeVault` — change the empty vault:

```typescript
const emptyVault: Vault = { wallets: [], pendingOperations: [] };
```

Update `unlockVault` — add migration for vaults without `pendingOperations`:

After `const vault: Vault = JSON.parse(vaultJson);` add:

```typescript
if (!vault.pendingOperations) {
  vault.pendingOperations = [];
}
```

**Step 2: Build web app to verify**

Run: `cd apps/web && pnpm build`
Expected: Build succeeds

**Step 3: Commit**

```bash
git add apps/web/src/lib/vault.ts
git commit -m "feat(web): add pendingOperations to vault"
```

---

### Task 7: Update App Context for Funding Operations

**Files:**
- Modify: `apps/web/src/lib/context.tsx`

**Step 1: Add funding operations to AppState and AppProvider**

Add to imports:

```typescript
import type { PendingOperation } from '@standalone/core';
```

Add to `AppState` interface:

```typescript
pendingOperations: PendingOperation[];
addPendingOperation: (op: PendingOperation) => Promise<void>;
updatePendingOperation: (id: string, updates: Partial<PendingOperation>) => Promise<void>;
removePendingOperation: (id: string) => Promise<void>;
```

Add state to `AppProvider`:

```typescript
const [pendingOperations, setPendingOperations] = useState<PendingOperation[]>([]);
```

Update `setup` callback — after `setWallets([])` add:

```typescript
setPendingOperations([]);
```

Update `unlock` callback — after `setWallets(vault.wallets)` add:

```typescript
setPendingOperations(vault.pendingOperations || []);
```

Update `lock` callback — after `setWallets([])` add:

```typescript
setPendingOperations([]);
```

Add three new callbacks:

```typescript
const addPendingOperation = useCallback(async (op: PendingOperation) => {
  const vault = getVault();
  vault.pendingOperations.push(op);
  await saveVault();
  setPendingOperations([...vault.pendingOperations]);
}, []);

const updatePendingOperation = useCallback(
  async (id: string, updates: Partial<PendingOperation>) => {
    const vault = getVault();
    const idx = vault.pendingOperations.findIndex((o) => o.id === id);
    if (idx === -1) throw new Error('Operation not found');
    vault.pendingOperations[idx] = { ...vault.pendingOperations[idx], ...updates };
    await saveVault();
    setPendingOperations([...vault.pendingOperations]);
  },
  [],
);

const removePendingOperation = useCallback(async (id: string) => {
  const vault = getVault();
  vault.pendingOperations = vault.pendingOperations.filter((o) => o.id !== id);
  await saveVault();
  setPendingOperations([...vault.pendingOperations]);
}, []);
```

Add all four new values to the `Provider` value:

```typescript
pendingOperations,
addPendingOperation,
updatePendingOperation,
removePendingOperation,
```

**Step 2: Build to verify**

Run: `cd apps/web && pnpm build`
Expected: Build succeeds

**Step 3: Commit**

```bash
git add apps/web/src/lib/context.tsx
git commit -m "feat(web): add pending operations to app context"
```

---

### Task 8: Install wagmi + viem

**Files:**
- Modify: `apps/web/package.json` (via pnpm add)

**Step 1: Install dependencies**

```bash
cd apps/web && pnpm add wagmi viem @tanstack/react-query
```

wagmi v2 requires `viem` and `@tanstack/react-query` as peer dependencies.

**Step 2: Verify install**

Run: `cd apps/web && pnpm build`
Expected: Build succeeds (wagmi not yet used, just installed)

**Step 3: Commit**

```bash
git add apps/web/package.json pnpm-lock.yaml
git commit -m "chore(web): install wagmi, viem, react-query"
```

---

### Task 9: Create wagmi Config

**Files:**
- Create: `apps/web/src/lib/wagmi.ts`

**Step 1: Create wagmi configuration**

```typescript
// apps/web/src/lib/wagmi.ts
'use client';

import { http, createConfig } from 'wagmi';
import { mainnet, arbitrum } from 'wagmi/chains';
import { injected } from 'wagmi/connectors';

export const wagmiConfig = createConfig({
  chains: [mainnet, arbitrum],
  connectors: [
    injected({ target: 'metaMask' }),
  ],
  transports: {
    [mainnet.id]: http(),
    [arbitrum.id]: http(),
  },
});
```

**Step 2: Verify compilation**

Run: `cd apps/web && pnpm build`
Expected: Build succeeds

**Step 3: Commit**

```bash
git add apps/web/src/lib/wagmi.ts
git commit -m "feat(web): add wagmi config for Ethereum + Arbitrum"
```

---

### Task 10: Add Web3 Providers to Layout

**Files:**
- Modify: `apps/web/src/app/layout.tsx`
- Create: `apps/web/src/lib/providers.tsx`

**Step 1: Create Providers wrapper component**

```typescript
// apps/web/src/lib/providers.tsx
'use client';

import { type ReactNode } from 'react';
import { WagmiProvider } from 'wagmi';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { wagmiConfig } from './wagmi';
import { AppProvider } from './context';

const queryClient = new QueryClient();

export function Providers({ children }: { children: ReactNode }) {
  return (
    <WagmiProvider config={wagmiConfig}>
      <QueryClientProvider client={queryClient}>
        <AppProvider>
          {children}
        </AppProvider>
      </QueryClientProvider>
    </WagmiProvider>
  );
}
```

**Step 2: Update layout.tsx to use Providers**

Replace the `AppProvider` import and wrapping in `layout.tsx` with `Providers`:

```typescript
import { Providers } from '@/lib/providers';
```

Replace `<AppProvider>{children}</AppProvider>` with `<Providers>{children}</Providers>`.

Remove the old `AppProvider` import.

**Step 3: Build to verify**

Run: `cd apps/web && pnpm build`
Expected: Build succeeds

**Step 4: Commit**

```bash
git add apps/web/src/lib/providers.tsx apps/web/src/app/layout.tsx
git commit -m "feat(web): add wagmi + react-query providers to layout"
```

---

### Task 11: Connect Wallet Component

**Files:**
- Create: `apps/web/src/components/connect-wallet.tsx`

**Step 1: Create MetaMask connect/disconnect component**

```typescript
// apps/web/src/components/connect-wallet.tsx
'use client';

import { useAccount, useConnect, useDisconnect } from 'wagmi';
import { Button } from '@/components/ui/button';

interface ConnectWalletProps {
  onConnected?: (address: string) => void;
}

export function ConnectWallet({ onConnected }: ConnectWalletProps) {
  const { address, isConnected } = useAccount();
  const { connect, connectors, isPending } = useConnect();
  const { disconnect } = useDisconnect();

  const handleConnect = () => {
    const metaMask = connectors.find((c) => c.id === 'injected');
    if (metaMask) {
      connect(
        { connector: metaMask },
        {
          onSuccess: (data) => {
            onConnected?.(data.accounts[0]);
          },
        },
      );
    }
  };

  if (isConnected && address) {
    return (
      <div className="flex items-center gap-3">
        <span className="text-sm text-muted-foreground font-mono">
          {address.slice(0, 6)}...{address.slice(-4)}
        </span>
        <Button variant="outline" size="sm" onClick={() => disconnect()}>
          Disconnect
        </Button>
      </div>
    );
  }

  return (
    <Button onClick={handleConnect} disabled={isPending}>
      {isPending ? 'Connecting...' : 'Connect MetaMask'}
    </Button>
  );
}
```

**Step 2: Build to verify**

Run: `cd apps/web && pnpm build`
Expected: Build succeeds

**Step 3: Commit**

```bash
git add apps/web/src/components/connect-wallet.tsx
git commit -m "feat(web): add MetaMask connect/disconnect component"
```

---

### Task 12: Fund Wallet Screen

**Files:**
- Create: `apps/web/src/components/fund-wallet.tsx`

This is the main funding screen. Flow: connect MetaMask -> select chain -> enter amount -> deposit.

**Step 1: Create the fund-wallet component**

```typescript
// apps/web/src/components/fund-wallet.tsx
'use client';

import { useState } from 'react';
import { useAccount, useDisconnect } from 'wagmi';
import { createRailgunProvider } from '@standalone/core';
import type { SupportedChain, PendingOperation } from '@standalone/core';
import { useApp } from '@/lib/context';
import { ConnectWallet } from './connect-wallet';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

interface FundWalletProps {
  walletId: string;
  walletAddress: string;
  onComplete: () => void;
  onCancel: () => void;
}

export function FundWallet({ walletId, walletAddress, onComplete, onCancel }: FundWalletProps) {
  const { addPendingOperation } = useApp();
  const { address: externalAddress, isConnected } = useAccount();
  const { disconnect } = useDisconnect();

  const [chain, setChain] = useState<SupportedChain>('ethereum');
  const [amount, setAmount] = useState('');
  const [isDepositing, setIsDepositing] = useState(false);
  const [error, setError] = useState('');

  const handleDeposit = async () => {
    if (!externalAddress || !amount) return;

    setIsDepositing(true);
    setError('');

    try {
      const provider = createRailgunProvider();
      await provider.init(chain);

      const result = await provider.deposit({
        chain,
        amount,
        token: 'ETH',
        fromAddress: externalAddress,
      });

      const operation: PendingOperation = {
        id: result.operationId,
        walletId,
        chain,
        amount,
        token: 'ETH',
        status: 'shielded',
        depositTxHash: result.txHash,
        railgunNote: result.railgunNote,
        depositedAt: result.depositedAt,
        minWithdrawAt: result.minWithdrawAt,
      };

      await addPendingOperation(operation);

      // Disconnect MetaMask — no external wallet data stored
      disconnect();

      onComplete();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Deposit failed');
    } finally {
      setIsDepositing(false);
    }
  };

  return (
    <Card className="max-w-md mx-auto">
      <CardHeader>
        <CardTitle>Fund Anonymously</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="rounded-md bg-yellow-500/10 border border-yellow-500/20 p-3 text-sm text-yellow-200">
          Make sure you remember your master password. If you lose access to the vault, funds in the pool will be lost forever.
        </div>

        <div className="text-sm text-muted-foreground">
          Ledger: <span className="font-mono">{walletAddress.slice(0, 10)}...{walletAddress.slice(-6)}</span>
        </div>

        {/* Step 1: Connect MetaMask */}
        <div className="space-y-2">
          <label className="text-sm font-medium">External Wallet</label>
          <ConnectWallet />
        </div>

        {isConnected && (
          <>
            {/* Step 2: Select chain */}
            <div className="space-y-2">
              <label className="text-sm font-medium">Chain</label>
              <div className="flex gap-2">
                <Button
                  variant={chain === 'ethereum' ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setChain('ethereum')}
                >
                  Ethereum
                </Button>
                <Button
                  variant={chain === 'arbitrum' ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setChain('arbitrum')}
                >
                  Arbitrum
                </Button>
              </div>
            </div>

            {/* Step 3: Enter amount */}
            <div className="space-y-2">
              <label className="text-sm font-medium">Amount (ETH)</label>
              <Input
                type="number"
                step="0.001"
                min="0"
                placeholder="0.1"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
              />
            </div>

            {error && (
              <p className="text-sm text-red-400">{error}</p>
            )}

            {/* Step 4: Deposit */}
            <Button
              className="w-full"
              onClick={handleDeposit}
              disabled={isDepositing || !amount || parseFloat(amount) <= 0}
            >
              {isDepositing ? 'Depositing...' : `Deposit ${amount || '0'} ETH to Privacy Pool`}
            </Button>
          </>
        )}

        <Button variant="ghost" className="w-full" onClick={onCancel}>
          Cancel
        </Button>
      </CardContent>
    </Card>
  );
}
```

**Step 2: Build to verify**

Run: `cd apps/web && pnpm build`
Expected: Build succeeds

**Step 3: Commit**

```bash
git add apps/web/src/components/fund-wallet.tsx
git commit -m "feat(web): add fund wallet screen"
```

---

### Task 13: Fund Status Screen

**Files:**
- Create: `apps/web/src/components/fund-status.tsx`

Shows pending operations for a wallet: timer until withdrawal allowed, withdraw button.

**Step 1: Create the fund-status component**

```typescript
// apps/web/src/components/fund-status.tsx
'use client';

import { useState, useEffect } from 'react';
import { createRailgunProvider } from '@standalone/core';
import type { PendingOperation } from '@standalone/core';
import { useApp } from '@/lib/context';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

interface FundStatusProps {
  operation: PendingOperation;
  walletAddress: string;
  onWithdrawn: () => void;
}

export function FundStatus({ operation, walletAddress, onWithdrawn }: FundStatusProps) {
  const { updatePendingOperation, removePendingOperation } = useApp();
  const [timeLeft, setTimeLeft] = useState('');
  const [canWithdraw, setCanWithdraw] = useState(false);
  const [isWithdrawing, setIsWithdrawing] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const update = () => {
      const now = Date.now();
      const remaining = operation.minWithdrawAt - now;

      if (remaining <= 0) {
        setCanWithdraw(true);
        setTimeLeft('Ready');
        return;
      }

      const minutes = Math.floor(remaining / 60000);
      const seconds = Math.floor((remaining % 60000) / 1000);
      setTimeLeft(`${minutes}m ${seconds}s`);
      setCanWithdraw(false);
    };

    update();
    const interval = setInterval(update, 1000);
    return () => clearInterval(interval);
  }, [operation.minWithdrawAt]);

  const handleWithdraw = async () => {
    setIsWithdrawing(true);
    setError('');

    try {
      const provider = createRailgunProvider();
      await provider.init(operation.chain);

      await updatePendingOperation(operation.id, { status: 'withdrawing' });

      await provider.withdraw({
        operationId: operation.id,
        railgunNote: operation.railgunNote,
        toAddress: walletAddress,
        chain: operation.chain,
      });

      await removePendingOperation(operation.id);
      onWithdrawn();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Withdrawal failed');
      await updatePendingOperation(operation.id, { status: 'shielded' });
    } finally {
      setIsWithdrawing(false);
    }
  };

  const statusLabel: Record<string, string> = {
    depositing: 'Depositing...',
    shielded: 'In Privacy Pool',
    withdrawing: 'Withdrawing...',
    complete: 'Complete',
    failed: 'Failed',
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">
          {operation.amount} {operation.token} — {operation.chain}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="flex justify-between text-sm">
          <span className="text-muted-foreground">Status</span>
          <span>{statusLabel[operation.status] || operation.status}</span>
        </div>

        <div className="flex justify-between text-sm">
          <span className="text-muted-foreground">Time until withdrawal</span>
          <span className={canWithdraw ? 'text-green-400' : ''}>{timeLeft}</span>
        </div>

        {/* Progress bar */}
        <div className="h-2 rounded-full bg-muted overflow-hidden">
          <div
            className="h-full bg-primary transition-all duration-1000"
            style={{
              width: `${Math.min(100, ((Date.now() - operation.depositedAt) / (operation.minWithdrawAt - operation.depositedAt)) * 100)}%`,
            }}
          />
        </div>

        {error && <p className="text-sm text-red-400">{error}</p>}

        {canWithdraw && operation.status === 'shielded' && (
          <Button
            className="w-full"
            onClick={handleWithdraw}
            disabled={isWithdrawing}
          >
            {isWithdrawing ? 'Withdrawing...' : 'Withdraw to Ledger'}
          </Button>
        )}

        <p className="text-xs text-muted-foreground">
          Longer wait = higher anonymity. You can withdraw anytime after the minimum period.
        </p>
      </CardContent>
    </Card>
  );
}
```

**Step 2: Build to verify**

Run: `cd apps/web && pnpm build`
Expected: Build succeeds

**Step 3: Commit**

```bash
git add apps/web/src/components/fund-status.tsx
git commit -m "feat(web): add fund status component with timer and withdraw"
```

---

### Task 14: Integrate Funding into Wallet Detail

**Files:**
- Modify: `apps/web/src/components/wallet-detail.tsx`

Add "Fund Anonymously" button and show pending operations.

**Step 1: Read current wallet-detail.tsx**

Read the current file to understand its structure before modifying.

**Step 2: Add funding UI to wallet detail**

Add imports:

```typescript
import { FundWallet } from './fund-wallet';
import { FundStatus } from './fund-status';
import { useApp } from '@/lib/context';
```

Add state for funding view:

```typescript
const [showFunding, setShowFunding] = useState(false);
```

Get pending operations from context:

```typescript
const { pendingOperations } = useApp();
const walletOperations = pendingOperations.filter((op) => op.walletId === wallet.id);
```

If `showFunding` is true, render `<FundWallet>` instead of wallet detail.

In the normal detail view, add after the "Transfer Wallet" button:

```tsx
<Button
  variant="outline"
  className="w-full"
  onClick={() => setShowFunding(true)}
>
  Fund Anonymously
</Button>

{walletOperations.length > 0 && (
  <div className="space-y-3">
    <h3 className="text-sm font-medium">Pending Deposits</h3>
    {walletOperations.map((op) => (
      <FundStatus
        key={op.id}
        operation={op}
        walletAddress={wallet.address}
        onWithdrawn={() => {}}
      />
    ))}
  </div>
)}
```

**Step 3: Build to verify**

Run: `cd apps/web && pnpm build`
Expected: Build succeeds

**Step 4: Commit**

```bash
git add apps/web/src/components/wallet-detail.tsx
git commit -m "feat(web): integrate funding into wallet detail"
```

---

### Task 15: Full Build + Test

**Files:** None (verification only)

**Step 1: Run all core tests**

Run: `cd packages/core && pnpm test`
Expected: All tests pass (14 tests: 9 existing + 5 privacy)

**Step 2: Build web app**

Run: `cd apps/web && pnpm build`
Expected: Build succeeds with no errors

**Step 3: Run full monorepo build**

Run: `pnpm build`
Expected: All packages build successfully

**Step 4: Commit any remaining changes**

```bash
git add -A
git commit -m "feat: privacy funding v1 — stub provider, wagmi, UI"
```

---

### Task 16: Deploy to Vercel

**Step 1: Push to main**

```bash
git push origin main
```

Or trigger Vercel deploy manually.

**Step 2: Verify deployment**

Open https://standalone-web-ten.vercel.app and verify:
- Unlock screen works
- Create wallet works
- Wallet detail shows "Fund Anonymously" button
- Fund flow shows MetaMask connect, chain selection, amount input
- Transfer and import still work

---

## Verification Checklist

- [ ] `pnpm test` — all 14+ tests pass
- [ ] `pnpm build` — full monorepo builds
- [ ] Core exports: `PrivacyProvider`, `PendingOperation`, `SupportedChain`, `createRailgunProvider`, `PRIVACY_CHAINS`, `MIN_POOL_WAIT_MS`
- [ ] Vault stores `pendingOperations[]` encrypted
- [ ] Context exposes `pendingOperations`, `addPendingOperation`, `updatePendingOperation`, `removePendingOperation`
- [ ] wagmi connects MetaMask on Ethereum + Arbitrum
- [ ] Fund flow: connect -> chain -> amount -> deposit -> timer -> withdraw
- [ ] MetaMask disconnects after deposit (no external wallet data stored)
- [ ] Warning about master password shown before deposit
- [ ] Deploy works on Vercel

## Future (Not in this plan)

- Real Railgun SDK integration (replace stub adapter)
- Transaction signing via MetaMask (deposit tx)
- Relayer integration for anonymous withdrawal
- Real-time balance updates after withdrawal
- Gas estimation for deposit transaction
