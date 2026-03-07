import { describe, it, expect } from 'vitest';
import { encrypt, decrypt } from '../crypto';

describe('crypto', () => {
  it('encrypts and decrypts data', async () => {
    const data = '0xabcdef1234567890abcdef1234567890abcdef1234567890abcdef1234567890';
    const password = 'test-password-123';

    const encrypted = await encrypt(data, password);

    expect(encrypted.encrypted).toBeTruthy();
    expect(encrypted.iv).toBeTruthy();
    expect(encrypted.salt).toBeTruthy();

    const decrypted = await decrypt(encrypted, password);
    expect(decrypted).toBe(data);
  });

  it('fails with wrong password', async () => {
    const data = 'secret-key';
    const password = 'correct-password';

    const encrypted = await encrypt(data, password);

    await expect(decrypt(encrypted, 'wrong-password')).rejects.toThrow();
  });

  it('produces different output for same input', async () => {
    const data = 'same-data';
    const password = 'same-password';

    const encrypted1 = await encrypt(data, password);
    const encrypted2 = await encrypt(data, password);

    expect(encrypted1.encrypted).not.toBe(encrypted2.encrypted);
    expect(encrypted1.iv).not.toBe(encrypted2.iv);
    expect(encrypted1.salt).not.toBe(encrypted2.salt);
  });
});
