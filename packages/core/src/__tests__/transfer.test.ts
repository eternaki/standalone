import { describe, it, expect } from 'vitest';
import { sealWallet, openTransferCode, isValidTransferCode } from '../transfer';

describe('transfer', () => {
  const fakePrivateKey = '0xabcdef1234567890abcdef1234567890abcdef1234567890abcdef1234567890';

  it('seals a wallet and opens the transfer code', async () => {
    const password = 'transfer-password';
    const code = await sealWallet(fakePrivateKey, password);

    expect(code).toMatch(/^phw_/);

    const recovered = await openTransferCode(code, password);
    expect(recovered).toBe(fakePrivateKey);
  });

  it('fails to open with wrong password', async () => {
    const code = await sealWallet(fakePrivateKey, 'correct');

    await expect(openTransferCode(code, 'wrong')).rejects.toThrow();
  });

  it('validates transfer code format', async () => {
    const code = await sealWallet(fakePrivateKey, 'pass');

    expect(isValidTransferCode(code)).toBe(true);
    expect(isValidTransferCode('not-a-code')).toBe(false);
    expect(isValidTransferCode('phw_invalid-base64!!')).toBe(false);
  });
});
