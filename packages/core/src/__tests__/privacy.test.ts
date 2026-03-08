import { describe, it, expect, beforeEach } from 'vitest';
import {
  createRailgunProvider,
  PRIVACY_CHAINS,
  MIN_POOL_WAIT_MS,
} from '../privacy';
import type { PrivacyProvider, DepositParams } from '../privacy';

describe('privacy', () => {
  describe('PRIVACY_CHAINS', () => {
    it('has ethereum and arbitrum', () => {
      expect(PRIVACY_CHAINS.ethereum.chainId).toBe(1);
      expect(PRIVACY_CHAINS.arbitrum.chainId).toBe(42161);
    });
  });

  describe('MIN_POOL_WAIT_MS', () => {
    it('is 1 hour', () => {
      expect(MIN_POOL_WAIT_MS).toBe(3_600_000);
    });
  });

  describe('createRailgunProvider', () => {
    let provider: PrivacyProvider;

    beforeEach(() => {
      provider = createRailgunProvider();
    });

    it('initializes without error', async () => {
      await expect(provider.init('ethereum')).resolves.not.toThrow();
    });

    it('deposits and returns operation data', async () => {
      await provider.init('ethereum');

      const params: DepositParams = {
        chain: 'ethereum',
        amount: '1.0',
        token: 'ETH',
        fromAddress: '0x1234567890abcdef1234567890abcdef12345678',
      };

      const result = await provider.deposit(params);

      expect(result.operationId).toBeTruthy();
      expect(result.txHash).toBeTruthy();
      expect(result.railgunNote).toBeTruthy();
      expect(result.depositedAt).toBeGreaterThan(0);
      expect(result.minWithdrawAt).toBe(result.depositedAt + MIN_POOL_WAIT_MS);
    });

    it('withdraws and returns tx hash', async () => {
      await provider.init('arbitrum');

      const depositResult = await provider.deposit({
        chain: 'arbitrum',
        amount: '0.5',
        token: 'ETH',
        fromAddress: '0x1234567890abcdef1234567890abcdef12345678',
      });

      const withdrawResult = await provider.withdraw({
        operationId: depositResult.operationId,
        railgunNote: depositResult.railgunNote,
        toAddress: '0xabcdef1234567890abcdef1234567890abcdef12',
        chain: 'arbitrum',
      });

      expect(withdrawResult.txHash).toBeTruthy();
    });

    it('returns status for known operation', async () => {
      await provider.init('ethereum');

      const result = await provider.deposit({
        chain: 'ethereum',
        amount: '1.0',
        token: 'ETH',
        fromAddress: '0x1234567890abcdef1234567890abcdef12345678',
      });

      const status = await provider.getStatus(result.operationId);
      expect(status).toBe('shielded');
    });

    it('returns failed for unknown operation', async () => {
      const status = await provider.getStatus('nonexistent');
      expect(status).toBe('failed');
    });
  });
});
