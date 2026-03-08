'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { openTransferCode, isValidTransferCode, getAddress } from '@standalone/core';
import { useApp } from '@/lib/context';

interface ImportWalletProps {
  onBack: () => void;
}

export function ImportWallet({ onBack }: ImportWalletProps) {
  const { addWallet } = useApp();
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  const handleImport = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!isValidTransferCode(code.trim())) {
      setError('Invalid transfer code. Must start with phw_');
      return;
    }

    setLoading(true);
    try {
      const privateKey = await openTransferCode(code.trim(), password);
      const address = getAddress(privateKey);

      await addWallet({
        id: crypto.randomUUID(),
        address,
        privateKey,
        status: 'active',
        createdAt: Date.now(),
      });

      setSuccess(true);
    } catch {
      setError('Failed to decrypt. Check your code and password.');
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <div className="min-h-screen bg-background p-4 max-w-lg mx-auto flex items-center justify-center">
        <Card className="w-full">
          <CardHeader>
            <CardTitle>Wallet Imported!</CardTitle>
            <CardDescription>
              You now have full control of all assets on all chains.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button className="w-full" onClick={onBack}>
              Back to Wallets
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background p-4 max-w-lg mx-auto">
      <Button variant="ghost" onClick={onBack} className="mb-4">
        Back
      </Button>

      <Card>
        <CardHeader>
          <CardTitle>Import Wallet</CardTitle>
          <CardDescription>
            Paste the transfer code and enter the password to import a wallet.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleImport} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="import-code">Transfer Code</Label>
              <Input
                id="import-code"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="phw_..."
                autoFocus
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="import-password">Password</Label>
              <Input
                id="import-password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password"
              />
            </div>

            {error && <p className="text-sm text-destructive">{error}</p>}

            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? 'Decrypting...' : 'Import'}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
