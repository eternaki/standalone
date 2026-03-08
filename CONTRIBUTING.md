# Contributing to Standalone

Thank you for your interest in contributing.

## Getting Started

1. Fork the repository
2. Clone your fork
3. Install dependencies: `pnpm install`
4. Create a branch: `git checkout -b feature/your-feature`
5. Make changes following the code conventions below
6. Run tests: `pnpm test`
7. Build: `pnpm build`
8. Submit a pull request

## Code Conventions

- TypeScript strict mode, no `any`
- Single quotes, trailing commas, 2-space indent
- No default exports (except Next.js pages/layouts)
- No classes — use plain functions and interfaces
- All business logic goes in `packages/core`, not in apps
- Tests in `src/__tests__/<module>.test.ts`

## Architecture Rules

- **Core-First:** Before adding logic to an app, ask: "Can this live in core?" If yes, it goes in core.
- **Core has zero platform dependencies.** Pure TypeScript + ethers.js + Web Crypto API.
- **Apps are thin UI layers** that consume core and handle platform-specific concerns (storage, clipboard, wallet connection).

## Security Rules

- Never log or expose private keys
- Never store external wallet data in vault
- Vault is always encrypted with AES-256-GCM
- Validate all user input at UI boundaries

## Running Tests

```bash
pnpm test              # all tests
cd packages/core && pnpm test   # core only
cd packages/core && pnpm test:watch  # watch mode
```

## License

By contributing, you agree that your contributions will be licensed under the AGPL-3.0 license.
