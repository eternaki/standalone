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
