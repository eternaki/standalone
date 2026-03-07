import { describe, it, expect } from 'vitest';
import { createWallet, getAddress } from '../wallet';

describe('wallet', () => {
  it('creates a wallet with id, address, and privateKey', () => {
    const wallet = createWallet();

    expect(wallet.id).toBeTruthy();
    expect(wallet.address).toMatch(/^0x[0-9a-fA-F]{40}$/);
    expect(wallet.privateKey).toMatch(/^0x[0-9a-fA-F]{64}$/);
  });

  it('creates unique wallets each time', () => {
    const w1 = createWallet();
    const w2 = createWallet();

    expect(w1.address).not.toBe(w2.address);
    expect(w1.privateKey).not.toBe(w2.privateKey);
    expect(w1.id).not.toBe(w2.id);
  });

  it('derives address from private key', () => {
    const wallet = createWallet();
    const address = getAddress(wallet.privateKey);

    expect(address).toBe(wallet.address);
  });
});
