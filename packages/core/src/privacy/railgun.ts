import type {
  PrivacyProvider,
  SupportedChain,
  DepositParams,
  DepositResult,
  WithdrawParams,
  WithdrawResult,
  OperationStatus,
} from './types';
import { MIN_POOL_WAIT_MS } from './types';

export function createRailgunProvider(): PrivacyProvider {
  const operations = new Map<string, { status: OperationStatus; depositedAt: number }>();

  return {
    async init(_chain: SupportedChain): Promise<void> {
      // TODO: Initialize Railgun SDK, load proving keys, connect to chain
    },

    async deposit(params: DepositParams): Promise<DepositResult> {
      // TODO: Real implementation would generate Railgun shield transaction
      const operationId = crypto.randomUUID();
      const now = Date.now();

      operations.set(operationId, { status: 'shielded', depositedAt: now });

      return {
        operationId,
        txHash: '0x' + 'stub'.repeat(16),
        railgunNote: 'stub_note_' + operationId,
        depositedAt: now,
        minWithdrawAt: now + MIN_POOL_WAIT_MS,
      };
    },

    async withdraw(_params: WithdrawParams): Promise<WithdrawResult> {
      // TODO: Real implementation would generate ZK proof and submit to relayer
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
