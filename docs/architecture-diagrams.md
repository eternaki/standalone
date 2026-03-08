# Standalone — Architecture & Flow Diagrams

## 1. System Architecture

```mermaid
graph TB
    subgraph Users
        UA[User A — Sender]
        UB[User B — Receiver]
    end

    subgraph "Monorepo"
        subgraph "packages/core"
            WALLET[wallet.ts<br/>createWallet, getAddress]
            CRYPTO[crypto.ts<br/>encrypt, decrypt<br/>AES-256-GCM + PBKDF2]
            TRANSFER[transfer.ts<br/>sealWallet, openTransferCode]
            BALANCE[balance.ts<br/>getBalance, getAllBalances]
            PRIVACY[privacy/<br/>PrivacyProvider interface<br/>Railgun adapter]
        end

        subgraph "apps/web"
            WEB_UI[Next.js UI<br/>React + shadcn/ui]
            VAULT[vault.ts<br/>Encrypted localStorage]
            CONTEXT[context.tsx<br/>AppProvider + useApp]
            WAGMI[wagmi.ts<br/>MetaMask connector]
        end

        subgraph "apps/mobile (planned)"
            MOBILE_UI[React Native UI<br/>Expo]
            SECURE_STORE[SecureStore<br/>expo-secure-store]
            WALLET_CONNECT[WalletConnect<br/>Mobile wallet connector]
        end
    end

    subgraph "External"
        BLOCKCHAIN[Ethereum / Arbitrum<br/>Public Blockchain]
        POOL[Privacy Pool<br/>Railgun Contracts]
        METAMASK[MetaMask<br/>External Wallet]
        RPC[RPC Providers<br/>Alchemy]
    end

    WEB_UI --> CONTEXT
    CONTEXT --> VAULT
    WEB_UI --> WAGMI
    WAGMI --> METAMASK

    MOBILE_UI --> SECURE_STORE
    MOBILE_UI --> WALLET_CONNECT

    CONTEXT --> WALLET
    CONTEXT --> CRYPTO
    CONTEXT --> TRANSFER
    WEB_UI --> BALANCE
    WEB_UI --> PRIVACY

    BALANCE --> RPC
    RPC --> BLOCKCHAIN
    PRIVACY --> POOL
    POOL --> BLOCKCHAIN
    METAMASK --> BLOCKCHAIN

    UA --> WEB_UI
    UB --> WEB_UI

    style PRIVACY fill:#1a1a2e,stroke:#e94560,color:#fff
    style POOL fill:#1a1a2e,stroke:#e94560,color:#fff
    style CRYPTO fill:#0f3460,stroke:#16213e,color:#fff
```

---

## 2. Core Package — Module Dependencies

```mermaid
graph LR
    INDEX[index.ts<br/>barrel exports] --> TYPES[types.ts]
    INDEX --> CRYPTO[crypto.ts]
    INDEX --> WALLET[wallet.ts]
    INDEX --> TRANSFER[transfer.ts]
    INDEX --> BALANCE[balance.ts]
    INDEX --> PRIVACY[privacy/index.ts]

    TRANSFER --> CRYPTO
    TRANSFER --> TYPES
    WALLET --> TYPES
    BALANCE --> TYPES
    CRYPTO --> TYPES
    PRIVACY --> CRYPTO
    PRIVACY --> TYPES

    style PRIVACY fill:#1a1a2e,stroke:#e94560,color:#fff
```

---

## 3. Full User Flow — Create to Transfer

```mermaid
sequenceDiagram
    actor Sender
    actor Receiver
    participant App as Standalone App
    participant Core as @standalone/core
    participant Vault as Encrypted Vault
    participant Pool as Privacy Pool
    participant Chain as Blockchain

    Note over Sender,Chain: === SETUP ===
    Sender->>App: Create master password
    App->>Core: encrypt(checkValue, password)
    App->>Vault: Save encrypted vault

    Note over Sender,Chain: === CREATE LEDGER ===
    Sender->>App: "Create Wallet"
    App->>Core: createWallet()
    Core-->>App: {id, address, privateKey}
    App->>Vault: Save wallet (encrypted)

    Note over Sender,Chain: === FUND ANONYMOUSLY ===
    Sender->>App: "Fund Anonymously"
    App->>App: Connect MetaMask (temporary)
    Sender->>Pool: Deposit ETH via MetaMask
    Note over Pool: ⏳ Minimum 1 hour wait<br/>Other users deposit & withdraw
    Sender->>App: "Withdraw to Ledger"
    App->>Core: privacy.withdraw(ledgerAddress)
    Pool->>Chain: ETH appears on ledger address
    App->>App: Disconnect MetaMask
    Note over Pool,Chain: ❌ No link between deposit and withdrawal

    Note over Sender,Chain: === TRANSFER LEDGER ===
    Sender->>App: "Transfer Wallet"
    Sender->>App: Set password for receiver
    App->>Core: sealWallet(privateKey, password)
    Core-->>App: phw_a8Kx9mQ2...zF4nB7
    Sender->>Receiver: Send code via Telegram
    Sender->>Receiver: Share password via voice call
    Sender->>App: "Confirm & Burn"
    App->>Vault: Delete wallet permanently

    Note over Sender,Chain: === IMPORT LEDGER ===
    Receiver->>App: "Import Wallet"
    Receiver->>App: Paste code + enter password
    App->>Core: openTransferCode(code, password)
    Core-->>App: privateKey
    App->>Core: getAddress(privateKey)
    App->>Vault: Save wallet (encrypted)
    Receiver->>App: Full control of all assets ✅
```

---

## 4. Anonymous Funding Flow (Privacy Pool)

```mermaid
flowchart TB
    START([User wants to fund ledger]) --> CONNECT[Connect MetaMask<br/>temporary connection]
    CONNECT --> SELECT[Select chain<br/>Ethereum / Arbitrum]
    SELECT --> AMOUNT[Enter amount]
    AMOUNT --> DEPOSIT[Deposit ETH into Privacy Pool<br/>via MetaMask transaction]

    DEPOSIT --> POOL{Privacy Pool<br/>Railgun}

    POOL --> WAIT[⏳ Wait minimum 1 hour<br/>Other users deposit & withdraw<br/>Anonymity set grows]

    WAIT --> READY{Min time passed?}
    READY -->|No| WAIT
    READY -->|Yes| WITHDRAW[User clicks<br/>'Withdraw to Ledger']

    WITHDRAW --> ZK[Generate ZK proof<br/>Proves right to withdraw<br/>without revealing deposit source]

    ZK --> RECEIVE[ETH arrives on<br/>Standalone ledger address]

    RECEIVE --> DISCONNECT[Disconnect MetaMask<br/>No external wallet data stored]

    DISCONNECT --> DONE([Ledger funded ✅<br/>No on-chain link to source])

    subgraph "On-chain visibility"
        V1[Someone deposited X ETH into pool]
        V2[Someone withdrew X ETH to address Y]
        V3[❌ No provable link between V1 and V2]
    end

    style POOL fill:#1a1a2e,stroke:#e94560,color:#fff
    style ZK fill:#1a1a2e,stroke:#e94560,color:#fff
    style DONE fill:#0a4d0a,stroke:#0f0,color:#fff
```

---

## 5. Data Storage Architecture

```mermaid
flowchart TB
    subgraph "Browser (Web)"
        LS[localStorage<br/>encrypted blobs only]
    end

    subgraph "Encrypted Vault"
        direction TB
        VAULT_KEY["standalone_vault<br/>(AES-256-GCM encrypted JSON)"]
        CHECK_KEY["standalone_check<br/>(password verification)"]
        SALT_KEY["standalone_salt"]
    end

    subgraph "Vault Contents (decrypted in memory only)"
        WALLETS["wallets[]<br/>id, address, privateKey, status, createdAt"]
        PENDING["pendingOperations[]<br/>id, walletId, chain, amount,<br/>status, depositTxHash,<br/>railgunNote, depositedAt, minWithdrawAt"]
    end

    subgraph "Mobile (planned)"
        SS[expo-secure-store<br/>hardware-backed encryption]
    end

    LS --> VAULT_KEY
    LS --> CHECK_KEY
    LS --> SALT_KEY

    VAULT_KEY -.->|"decrypt with<br/>master password"| WALLETS
    VAULT_KEY -.->|"decrypt with<br/>master password"| PENDING

    PASSWORD[Master Password<br/>in memory only ⚠️] -.->|PBKDF2 100k iterations| VAULT_KEY

    style PASSWORD fill:#8b0000,stroke:#ff0000,color:#fff
    style VAULT_KEY fill:#0f3460,stroke:#16213e,color:#fff
```

---

## 6. Security — Two-Channel Transfer

```mermaid
flowchart LR
    subgraph "Sender"
        SEAL[Seal wallet<br/>with password]
    end

    subgraph "Channel 1 — Telegram"
        CODE["phw_a8Kx9mQ2...zF4nB7<br/>(encrypted private key)"]
    end

    subgraph "Channel 2 — Voice Call"
        PASS["Password: blue42<br/>(decryption key)"]
    end

    subgraph "Receiver"
        IMPORT[Import wallet<br/>code + password = private key]
    end

    SEAL --> CODE
    SEAL --> PASS
    CODE --> IMPORT
    PASS --> IMPORT

    ATTACKER["🔴 Attacker intercepts<br/>only one channel"]
    ATTACKER -.->|"has code but<br/>no password"| CODE
    ATTACKER -.->|"has password but<br/>no code"| PASS

    style ATTACKER fill:#8b0000,stroke:#ff0000,color:#fff
    style IMPORT fill:#0a4d0a,stroke:#0f0,color:#fff
```

---

## 7. Privacy Model — What Is Visible On-Chain

```mermaid
flowchart TB
    subgraph "Visible on blockchain 👁️"
        TX1["Tx: Address A deposits 1 ETH<br/>into privacy pool"]
        TX2["Tx: 1 ETH withdrawn from pool<br/>to Address B"]
        TX3["Address B has 1 ETH balance"]
    end

    subgraph "NOT visible ❌"
        LINK["A → B connection"]
        OWNER["Who owns Address B"]
        TRANSFER_EVENT["Ledger transfer<br/>between users"]
        NEW_OWNER["New owner of Address B<br/>after transfer"]
    end

    TX1 -.-x|"cannot prove"| LINK
    TX2 -.-x|"cannot prove"| LINK
    TX3 -.-x|"unknown"| OWNER

    style LINK fill:#8b0000,stroke:#ff0000,color:#fff
    style OWNER fill:#8b0000,stroke:#ff0000,color:#fff
    style TRANSFER_EVENT fill:#8b0000,stroke:#ff0000,color:#fff
    style NEW_OWNER fill:#8b0000,stroke:#ff0000,color:#fff
```

---

## 8. Supported Chains

```mermaid
graph LR
    subgraph "Mainnet Chains"
        ETH[Ethereum<br/>High security<br/>Expensive gas]
        ARB[Arbitrum<br/>L2 rollup<br/>Cheap gas]
    end

    subgraph "Privacy Pool"
        RAIL[Railgun<br/>deployed on both chains]
    end

    subgraph "Testnet (dev only)"
        SEP[Sepolia<br/>No privacy pool<br/>Testing only]
    end

    ETH --> RAIL
    ARB --> RAIL

    style SEP fill:#333,stroke:#666,color:#999
    style RAIL fill:#1a1a2e,stroke:#e94560,color:#fff
```
