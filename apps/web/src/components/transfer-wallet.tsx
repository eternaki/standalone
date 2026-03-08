'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { sealWallet } from '@standalone/core';
import { useApp } from '@/lib/context';
import type { StandaloneWallet } from '@standalone/core';

interface TransferWalletProps {
  wallet: StandaloneWallet;
  onBack: () => void;
}

export function TransferWallet({ wallet, onBack }: TransferWalletProps) {
  const { updateWallet, removeWallet } = useApp();
  const [step, setStep] = useState<'password' | 'code' | 'burned'>('password');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSeal = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (password.length < 4) {
      setError('Password must be at least 4 characters');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    setLoading(true);
    try {
      const transferCode = await sealWallet(wallet.privateKey, password);
      setCode(transferCode);
      await updateWallet(wallet.id, { status: 'pending-transfer' });
      setStep('code');
    } catch {
      setError('Failed to generate transfer code');
    } finally {
      setLoading(false);
    }
  };

  const copyCode = async () => {
    await navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleBurn = async () => {
    await removeWallet(wallet.id);
    setStep('burned');
  };

  const handleCancel = async () => {
    await updateWallet(wallet.id, { status: 'active' });
    onBack();
  };

  if (step === 'burned') {
    return (
      <div className="min-h-screen bg-background p-4 max-w-lg mx-auto flex items-center justify-center">
        <Card className="w-full">
          <CardHeader>
            <CardTitle>Access Burned</CardTitle>
            <CardDescription>
              Your access to this wallet has been permanently removed.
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

  if (step === 'code') {
    return (
      <div className="min-h-screen bg-background p-4 max-w-lg mx-auto">
        <Card>
          <CardHeader>
            <CardTitle>Transfer Code Ready</CardTitle>
            <CardDescription>
              Send this code via any messenger. Share the password separately.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="bg-muted p-3 rounded-md font-mono text-xs break-all">
              {code}
            </div>

            <Button className="w-full" onClick={copyCode}>
              {copied ? 'Copied!' : 'Copy Code'}
            </Button>

            <div className="flex gap-2">
              <Button variant="outline" className="flex-1" onClick={handleCancel}>
                Cancel Transfer
              </Button>
              <Button variant="destructive" className="flex-1" onClick={handleBurn}>
                Confirm & Burn
              </Button>
            </div>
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
          <CardTitle>Transfer Wallet</CardTitle>
          <CardDescription>
            Set a password for the recipient. They will need it to import the wallet.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSeal} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="transfer-password">Password for recipient</Label>
              <Input
                id="transfer-password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Set a password"
                autoFocus
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="transfer-confirm">Confirm password</Label>
              <Input
                id="transfer-confirm"
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Confirm password"
              />
            </div>

            {error && <p className="text-sm text-destructive">{error}</p>}

            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? 'Generating...' : 'Generate Transfer Code'}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
