# Security Policy

## Reporting a Vulnerability

If you discover a security vulnerability, please report it responsibly.

**Do NOT open a public GitHub issue for security vulnerabilities.**

Instead, email: **security@eternaki.com**

We will respond within 48 hours and work with you to understand and address the issue.

## Scope

Security issues we care about:

- Private key exposure or leakage
- Vault encryption bypass
- Transfer code decryption without password
- Memory leaks of sensitive data (keys, passwords)
- XSS, injection, or other web vulnerabilities

## Security Model

- Private keys are encrypted at rest (AES-256-GCM + PBKDF2 100k iterations)
- Transfer codes are encrypted with user-chosen passwords
- Master password is never persisted to storage
- Keys are overwritten with random bytes before deletion
- No server-side storage — all data is client-side only
- External wallet (MetaMask) connects temporarily and is disconnected after use
