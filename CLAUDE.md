# Standalone — Development Guidelines

## Project Overview

Anonymous crypto transfer app. Users create wallets (ledgers), fund them anonymously via privacy pools, and transfer entire ledgers to other users off-chain via encrypted transfer codes.

**Analogy:** Standalone wallet = cold wallet (ledger). We transfer the entire ledger, not funds from it.

## Architecture

Monorepo: core package shared across all apps.

- `packages/core` — Pure business logic (crypto, wallets, transfers, privacy). No UI, no framework dependencies. Must work in any JS runtime (browser, React Native, Node.js). **All business logic goes here** — apps are thin UI layers that consume core.
- `apps/web` — Next.js frontend. UI + storage layer only, all logic from core.
- `apps/mobile` — React Native app (planned). Will share the same core package.

### Core-First Principle
Before adding logic to an app, ask: "Can this live in core?" If yes — it must go in core. Apps only handle:
- UI rendering and user interaction
- Platform-specific storage (localStorage for web, AsyncStorage/SecureStore for mobile)
- Platform-specific wallet connection (MetaMask for web, WalletConnect for mobile)

## Tech Stack

- **Monorepo:** pnpm workspaces + Turborepo
- **Language:** TypeScript, strict mode everywhere
- **Core:** ethers.js, Web Crypto API (AES-256-GCM, PBKDF2)
- **Web:** Next.js 16, React 19, Tailwind CSS 4, shadcn/ui
- **Testing:** vitest
- **Deploy:** Vercel

## Commands

```bash
pnpm test              # run all tests (from root)
pnpm build             # build all packages (from root)
pnpm dev               # dev server (from root)

# Core only
cd packages/core && pnpm test
cd packages/core && pnpm test:watch

# Web only
cd apps/web && pnpm build
cd apps/web && pnpm dev
```

## Code Conventions

### General
- TypeScript strict mode, no `any`
- ESM modules (`"type": "module"` in core)
- Single quotes, trailing commas, 2-space indent
- No default exports except Next.js pages/layouts
- Prefer `async/await` over `.then()` chains
- No classes — use plain functions and interfaces

### Core Package
- All crypto operations use Web Crypto API (not Node.js crypto)
- Export everything through `src/index.ts` barrel file
- Types in `src/types.ts`, exported from index
- Pure functions where possible — no side effects
- New modules get their own file: `src/<module>.ts`
- Tests in `src/__tests__/<module>.test.ts`

### Web App
- `'use client'` directive on all interactive components
- Components in `apps/web/src/components/`
- Shared lib code in `apps/web/src/lib/`
- UI primitives (shadcn) in `apps/web/src/components/ui/`
- Import core as `@standalone/core`
- Import local paths as `@/lib/...`, `@/components/...`
- All app state flows through `AppProvider` context (`@/lib/context.tsx`)
- Vault (encrypted localStorage) is the single source of truth

### Testing
- Use vitest with `describe/it/expect`
- Test files: `src/__tests__/<module>.test.ts`
- Test both success and failure paths
- Crypto tests must verify: encrypt/decrypt roundtrip, wrong password rejection, unique output per call

## Security Rules

- **Never log or expose private keys** in console, error messages, or UI
- **Never store external wallet data** (MetaMask addresses, etc.) in vault
- **Vault is always encrypted** with AES-256-GCM + PBKDF2 (100k iterations)
- **Transfer codes are encrypted** with user-chosen password
- **Privacy pool notes** (`railgunNote`) must be stored in encrypted vault only
- Master password is never persisted — only held in memory while unlocked
- Validate all user input at UI boundaries

## Key Design Decisions

- Ledger transfer is **off-chain** — we pass encrypted private keys, not on-chain transactions
- Privacy pool breaks the on-chain link between funding source and ledger address
- `PrivacyProvider` is an abstract interface — concrete protocol (Railgun) is an adapter
- External wallet (MetaMask) connects temporarily for deposit only, then disconnects
- Minimum 1 hour wait in privacy pool before withdrawal allowed

## File Structure

```
packages/core/src/
  index.ts          — barrel exports
  types.ts          — shared types
  crypto.ts         — encrypt/decrypt (AES-GCM)
  wallet.ts         — createWallet, getAddress
  transfer.ts       — sealWallet, openTransferCode, isValidTransferCode
  balance.ts        — getBalance, getAllBalances, CHAINS config
  privacy/          — anonymous funding (planned)
    types.ts
    railgun.ts
    index.ts

apps/web/src/
  app/
    layout.tsx      — root layout with AppProvider
    page.tsx        — main app shell
  lib/
    vault.ts        — encrypted localStorage layer
    context.tsx     — React context (AppProvider, useApp)
    utils.ts        — cn() helper
  components/
    unlock-screen.tsx
    wallet-list.tsx
    wallet-card.tsx
    wallet-detail.tsx
    create-wallet-button.tsx
    transfer-wallet.tsx
    import-wallet.tsx
    ui/             — shadcn primitives
```

## Deployment

- Vercel, deployed from monorepo root
- `vercel.json` in root: `installCommand: pnpm install`, `buildCommand: cd apps/web && pnpm next build`
- `packageManager: pnpm@9.1.0` in root `package.json`
- Production URL: https://standalone-web-ten.vercel.app
