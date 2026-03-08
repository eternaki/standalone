# Standalone

Anonymous crypto transfers by passing encrypted wallet keys instead of making blockchain transactions.

**The Ledger experience, without the hardware.**

## How It Works

```
Traditional:  Send tokens  ->  on-chain transaction  ->  visible, traceable
Standalone:   Send key     ->  off-chain transfer     ->  invisible, untraceable
```

1. **Create** — Generate a new wallet (ledger). No seed phrase shown. Black box.
2. **Fund** — Deposit crypto anonymously via privacy pool (Railgun). On-chain link broken.
3. **Transfer** — Encrypt the private key with a password, get a transfer code (`phw_...`).
4. **Handoff** — Send code via any messenger, share password separately.
5. **Burn** — Destroy your access permanently. Irreversible.

The receiver pastes the code, enters the password, and gets full control of all assets on all EVM chains.

## Key Properties

- **No blockchain transaction at transfer** — ownership changes invisibly
- **Multi-chain by default** — one key = all EVM networks (Ethereum, Arbitrum, etc.)
- **No server** — pure client, zero backend
- **Non-custodial** — app never has access to funds
- **Two-channel security** — code via one channel, password via another
- **Compliant privacy** — Railgun with Private Proofs of Innocence (not Tornado Cash)

## Architecture

```
standalone/
  packages/
    core/           <- All business logic (zero platform deps)
      wallet.ts         - create wallets, derive addresses
      crypto.ts         - AES-256-GCM encrypt/decrypt
      transfer.ts       - seal/open transfer codes
      balance.ts        - read balances via RPC
      privacy/          - anonymous funding (Railgun adapter)

  apps/
    web/            <- Next.js + shadcn/ui
    mobile/         <- React Native + Expo (planned)
```

**Core-First Principle:** All business logic lives in `packages/core`. Apps are thin UI layers.

## Tech Stack

| Component | Technology |
|-----------|-----------|
| Monorepo | pnpm + Turborepo |
| Language | TypeScript (strict) |
| Core | ethers.js + Web Crypto API |
| Web | Next.js, React, Tailwind CSS, shadcn/ui |
| Encryption | AES-256-GCM + PBKDF2 (100k iterations) |
| Privacy Pool | Railgun SDK |
| Backend | **None** |
| Database | **None** |

## Getting Started

```bash
# Install dependencies
pnpm install

# Run all tests
pnpm test

# Start dev server
pnpm dev

# Build
pnpm build
```

### Prerequisites

- Node.js 18+
- pnpm 9+

## Security

- Private keys never shown to the user (black box)
- Vault encrypted with AES-256-GCM + PBKDF2 (100k iterations)
- Transfer codes encrypted with user-chosen password
- Master password never persisted — held in memory only while unlocked
- Keys overwritten with random bytes before deletion (burn)
- MetaMask connected temporarily for deposit only, then disconnected

## Documentation

- [Product Requirements](docs/prd.md)
- [Technical Design](docs/technical-design.md)
- [Architecture Diagrams](docs/architecture-diagrams.md)
- [Project Context](docs/project-context.md)
- [Privacy Funding Design](docs/plans/2026-03-08-privacy-funding-design.md)

## License

Copyright (c) 2026 Eternaki

This project is licensed under the **GNU Affero General Public License v3.0 (AGPL-3.0)**.

This means you can view, fork, and modify the code, but:
- Any modified version you deploy must also be open-sourced under AGPL-3.0
- You must provide access to the source code for any network service based on this code
- You must preserve copyright notices

See [LICENSE](LICENSE) for the full text.
