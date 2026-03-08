# Standalone — Anonymous Funding Design

## Goal

Add anonymous wallet (ledger) funding via privacy pool. Users can deposit crypto from an external wallet (MetaMask) into a privacy pool, wait for minimum anonymity period, then withdraw to their Standalone ledger with no on-chain link between source and destination.

## Supported Chains

- Ethereum mainnet
- Arbitrum

## Privacy Protocol

**Railgun** as first adapter, behind an abstract `PrivacyProvider` interface. If Railgun is blocked/deprecated, swap to another adapter without changing app logic.

Railgun uses **Private Proofs of Innocence** — cryptographic proof that deposit is not from sanctioned addresses. This keeps the system legal and compliant.

## Architecture

```
packages/core/src/
  privacy/
    types.ts          — PrivacyProvider interface, PendingOperation, SupportedChain
    railgun.ts        — Railgun SDK adapter
    index.ts          — export

apps/web/src/
  lib/
    wagmi.ts          — wagmi config: Ethereum + Arbitrum, MetaMask connector
  components/
    fund-wallet.tsx   — main funding screen (select chain, amount, deposit)
    fund-status.tsx   — progress bar, timer, withdraw button
    connect-wallet.tsx — temporary MetaMask connection
```

## Types

```typescript
interface PrivacyProvider {
  init(chain: SupportedChain): Promise<void>;
  deposit(params: DepositParams): Promise<DepositResult>;
  withdraw(params: WithdrawParams): Promise<WithdrawResult>;
  getShieldedBalance(token: string): Promise<string>;
  getStatus(operationId: string): Promise<OperationStatus>;
}

type SupportedChain = 'ethereum' | 'arbitrum';

type OperationStatus =
  | 'depositing'
  | 'shielded'
  | 'withdrawing'
  | 'complete'
  | 'failed';

interface PendingOperation {
  id: string;
  walletId: string;
  chain: SupportedChain;
  amount: string;
  token: string;
  status: OperationStatus;
  depositTxHash: string;
  railgunNote: string;
  depositedAt: number;
  minWithdrawAt: number;    // depositedAt + 3600000 (1 hour)
}
```

## Updated Vault Structure

```typescript
interface Vault {
  wallets: StandaloneWallet[];
  pendingOperations: PendingOperation[];
}
```

`railgunNote` (key to funds in pool) stored encrypted in vault. Loss of master password = loss of funds in pool.

## Minimum Wait Time

- Ethereum mainnet: 1 hour
- Arbitrum: 1 hour

Manual withdraw after minimum time. Longer wait = higher anonymity.

## User Flow

```
1. User taps "Fund Anonymously" on their ledger
2. Selects chain (Ethereum / Arbitrum)
3. Enters amount
4. Connects MetaMask (temporary, for this operation only)
5. Confirms transaction in MetaMask (ETH → privacy pool)
6. MetaMask disconnects, no external wallet data stored
7. Waiting screen: "In pool, minimum 1 hour"
8. After 1h+, user taps "Withdraw to ledger"
9. Ledger balance updated, on-chain link broken
```

## External Wallet Policy

- MetaMask connected temporarily, only for deposit transaction
- No external wallet address stored in vault
- After deposit, external wallet connection is forgotten

## On-chain Visibility

- Someone sent X ETH to privacy pool ✓ (visible)
- Someone withdrew X ETH to address Y ✓ (visible)
- Link between deposit and withdrawal — **absent** ✓
- Ledger transfer between users — **off-chain** ✓

## Warning Before Deposit

> Make sure you remember your master password. If you lose access to the vault, funds in the pool will be lost forever.

## Testing Strategy

- Unit tests with mocked PrivacyProvider
- Local testing with Hardhat/Anvil mainnet fork
- Minimal real test on Arbitrum mainnet (low gas cost)
