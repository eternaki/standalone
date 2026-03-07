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
