# Standalone — Product Requirements Document

**Date:** 2026-03-07
**Status:** Draft

---

## 1. Vision

Anonymous crypto transfers by passing encrypted wallet keys instead of making blockchain transactions.

**Analogy:** Handing over a Ledger device. No transaction on the blockchain. Ownership changes invisibly. Digital cash.

---

## 2. Problem

Today, any person can:
- See your wallet address and all transactions
- Trace the full chain of transfers
- Eventually identify you as a person behind the wallet

Existing "solutions" (Tornado Cash, mixers) are illegal because they mix funds on-chain and have no compliance mechanisms.

**There is no legal way to transfer crypto anonymously.**

---

## 3. Solution

Don't transfer tokens. Transfer the wallet itself.

```
Traditional:  Send tokens  →  on-chain transaction  →  visible, traceable
Standalone:   Send key     →  off-chain transfer     →  invisible, untraceable
```

The app creates wallets, shows balances (read-only), and transfers encrypted keys. It does NOT send transactions, swap tokens, or interact with the blockchain beyond reading balances.

---

## 4. Core Flow

```
CREATE  →  FUND  →  SEAL  →  HANDOFF  →  BURN
```

### CREATE
- User taps "Create Wallet"
- App generates a new private key in the background
- User never sees seed phrase or private key (black box)
- App shows only the wallet address (for funding)
- One button, instant

### FUND
- User funds the ledger anonymously via privacy pool (Railgun)
- Flow: Connect MetaMask → deposit to pool → wait 1h+ → withdraw to ledger
- On-chain link between funding source and ledger address is broken
- Supported chains: Ethereum mainnet, Arbitrum
- MetaMask connected temporarily, no external wallet data stored

### SEAL
- User taps "Transfer Wallet"
- User sets a password for the recipient
- App encrypts the private key (AES-256-GCM)
- App generates code: `phw_a8Kx9mQ2...zF4nB7` (~200 chars)
- User copies the code

### HANDOFF
- User sends code via any messenger (Telegram, WhatsApp, Signal, SMS, email)
- User shares password via a separate channel (different messenger, voice, in person)
- Code is useless without password
- No server involved

### BURN
- Triggered after receiver confirms import (sender taps "Confirm & Burn")
- App destroys local copy of the private key
- Secure memory wipe (overwrite before delete)
- Wallet removed from sender's list
- Irreversible

### Cancel
- Before BURN, sender can cancel the transfer
- Cancellation invalidates the generated code (new encryption key)
- Wallet returns to normal state

---

## 5. Receiving

```
1. Open app → "Import Wallet"
2. Paste the encrypted code
3. Enter the password
4. Key decrypted and saved to secure storage
5. Full control of all assets on all chains
```

Two inputs. Done.

---

## 6. Re-Transfer

Receiver can transfer the wallet again using the same flow:
SEAL → HANDOFF → BURN

Each transfer adds another layer of anonymity:
```
Owner A funds wallet     ← visible on blockchain
Owner A → Owner B        ← invisible
Owner B → Owner C        ← invisible
Owner C → Owner D        ← invisible
```

---

## 7. App Model

There is no "main wallet." The app is a collection of wallets.

```
Standalone App
  │
  ├── Wallet 1 — $500 (funded)
  ├── Wallet 2 — $200 (funded)
  ├── Wallet 3 — $0   (empty, just created)
  │
  ├── [+ Create New Wallet]
  │
  └── Each wallet:
        ├── Address (for funding)
        ├── Balance (read-only, all networks)
        ├── Status (active / pending transfer)
        ├── [Transfer] → seal + code + burn
        └── [Cancel Transfer] (if pending)
```

---

## 8. Key Properties

### Multi-chain by Default
One private key = one address on ALL EVM networks. Transfer the key = transfer everything on all chains. No bridges, no fees, no network selection.

### No Server
Zero backend. The encrypted code travels through user-chosen messengers. The app is a pure client.

### Non-custodial
The app never has access to funds. It doesn't know who users are or that transfers happened.

### No Transactions
The app does NOT send blockchain transactions. No gas needed. If users want to spend crypto, they import the key into MetaMask or any other wallet.

### Black Box
User never sees seed phrase or private key. Key exists only inside secure storage. Exported only as encrypted code.

---

## 9. Flow Diagram

```mermaid
flowchart TD
    A["Create Wallet"] --> B["Fund Wallet"]
    B --> C["Transfer Wallet"]
    C --> D["Set Password"]
    D --> E["Copy Encrypted Code"]
    E --> F["Send Code via Messenger"]
    E --> G["Share Password Separately"]
    F --> H{"Receiver Imported?"}
    G --> H
    H -->|"Yes"| I["Confirm and Burn Key"]
    H -->|"No, cancel"| C
    I --> J["Access Destroyed"]

    F -.-> K["Paste Code"]
    G -.-> L["Enter Password"]
    K --> L
    L --> M["Wallet Imported"]
    M --> N["Full Control All Chains"]
    N -.->|"Re-transfer"| C

    B -.->|"Only on-chain tx"| O["Blockchain sees funding only"]

    style J fill:#FF4444,color:#fff
    style N fill:#22C55E,color:#fff
    style O fill:#FF6B6B,color:#fff
```

[Open diagram in Mermaid editor](https://mermaid.ai/live/edit?utm_source=mermaid_mcp_server&utm_medium=remote_server&utm_campaign=claude#pako:eNp1kstOwzAQRX9lZLaUBYIuugA1aVL6RlAJIcLCcic0wrUr2wUiyr8zsYtLi_Aq43sydx7-ZEIvkHVYKfW7WHLjYN4rFNDpPhUsNcgdwgOXEl3BnqHVuoKEhHyjFvvr8EPi1ZTUueHKlmiOidQTPSLu0cEtt_Zdm0WUe17OGl-9riFTwtRrhwtIqcZIZZ7KfRIVNHirOEzQWlQvaI7IfkNSZxgN4R7X3FBjso5s7tmbz4LdocDqjYofrNbakP11wb4C1A9QCG6aYFuwR7QF28LAl63KyqyAU13JxigY4d7hh5_qUxBcCZTNb2kQBz7zkHJ0haBGoIfWGV1jmE6s8YyoEVHUCu3lYC79oI5JzZSj-v_Md-RNxiEY-2BCdFhSbDfiE09M_balJDNFFUnoNt9LXikbyam33jaza7nd7nfNxacRgJmSNWjVEk0CcB8NNSOHRGrxGi4tooWS3lelXgjd7Sjksa6WCEMoKyk7J3l-QedUaKlN56Qsy9_QdAedn6eXl9k_0Cxmaift5ABiX98P3_Cc)

---

## 10. Legal Position

### Why This Is Legal

| Factor | Tornado Cash (sanctioned) | Standalone |
|--------|----------------------|-------------------|
| Compliance | No checks, anyone can use | Railgun Private Proofs of Innocence — sanctioned addresses blocked |
| On-chain mixing | Unregulated pool | Compliant privacy pool with ZK proofs |
| What happens on-chain | Deposit + withdrawal | Deposit → pool → withdrawal (no link). Ledger transfer is off-chain |
| Server involvement | Permanent smart contract | Privacy pool contract + client-side app |
| Analogy | Money laundering machine | Handing over a ledger device |

### Legal Precedents
- Ledger/Trezor — physically transferable, legal
- Ballet crypto cards — pre-loaded wallets as gift cards, legal
- Paper wallets — seed phrase on paper, legal
- MetaMask "Export Private Key" — allows sharing keys, legal

### Non-custodial = Not a Money Transmitter
By FinCEN definition, a money transmitter "accepts and transmits money." Standalone does neither. It generates and encrypts keys on the user's device.

### Risks
- **"Facilitating" argument** — mitigated by: precedent (Ledger, MetaMask), non-custodial model, future Proof of Innocence
- **Travel Rule** — does not apply to non-custodial wallets, and there is no on-chain "transfer"

---

## 11. Why This Doesn't Exist

1. **Everyone thinks complex** — Industry obsessed with on-chain privacy (ZK, ring signatures, mixers)
2. **Fear of regulators** — Big wallets won't risk "anonymous transfer" features
3. **Trust problem** — Sender can keep key copy (same as Ledger, not a real blocker)
4. **No business model** — No transaction = no fee
5. **Too simple** — No investor pitch in "key generation + encryption"

---

## 12. Security

### Two-Channel Transfer
- Code via one channel, password via another
- Both must be compromised to steal funds

### Encryption
- AES-256-GCM with PBKDF2 key derivation
- Unique IV and salt per transfer
- Code useless without password

### Key Storage
- Platform secure storage (Keychain iOS / Keystore Android)
- Never in plaintext, logs, or regular storage

### Burn Mechanism
- Secure overwrite before deletion
- Irreversible after confirmation
- Sender loses all access

### Trust Problem (Sender Keeps Key)
Same as Ledger — social trust. Future mitigation: smart contract wallets with on-chain ownership transfer.

---

## 13. UX Screens

### Sender

```
Screen 1: Wallet List
  [Wallet 1 — $500]
  [Wallet 2 — $200]
  [+ Create New Wallet]

Screen 2: Wallet Detail
  Address: 0xF7a2...3B91
  Balance: $500 (Ethereum, Polygon)
  [Copy Address]
  [Transfer Wallet]

Screen 3: Set Password
  "Set a password for the recipient"
  [Password]
  [Confirm password]
  [Generate Code]

Screen 4: Code Ready
  ┌─────────────────────────┐
  │ phw_a8Kx9mQ2...zF4nB7  │
  │ [Copy Code]             │
  └─────────────────────────┘
  "Send code via any messenger.
   Share password separately."
  [Cancel Transfer]
  [Confirm & Burn Access]

Screen 5: Burned
  "Your access has been permanently removed."
```

### Receiver

```
Screen 1: Import
  [Import Wallet]

Screen 2: Enter Code + Password
  [Paste code]
  [Enter password]
  [Import]

Screen 3: Success
  "Wallet imported!"
  Balance: $500 across 2 networks
```

---

## 14. Future (Not in v1)

| Feature | Description |
|---------|------------|
| Wallet collection | Multiple wallets as "digital bills" |
| Amount splitting | Break wallet into smaller ones |
| NFC / QR transfer | Additional transfer methods |
| Physical NFC cards | Pre-loaded cards as product |
| Protocol fee | Monetization at seal step |
| Crypto gift cards | Pre-loaded wallets as gifts |

---

## 15. Success Metrics

| Metric | What it measures |
|--------|-----------------|
| Wallets created | Adoption |
| Transfer codes generated | Feature usage |
| Import success rate | UX quality (target: >95%) |
| Wallets per user | Engagement |

---

## 16. Summary

Standalone is digital cash:

1. **Create** — one button, no seed phrase
2. **Fund** — send crypto to the address
3. **Transfer** — encrypt key, copy code, send via messenger
4. **Burn** — destroy access permanently

No blockchain transaction at transfer. No server. No data stored. Multi-chain by default. Legal. Simple.

**Positioning:** The Ledger experience, without the hardware.
