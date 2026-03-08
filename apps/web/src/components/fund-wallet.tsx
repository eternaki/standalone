'use client';

import { useState } from 'react';
import { useAccount, useDisconnect } from 'wagmi';
import { createRailgunProvider } from '@standalone/core';
import type { SupportedChain, PendingOperation } from '@standalone/core';
import { useApp } from '@/lib/context';
import { ConnectWallet } from './connect-wallet';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

interface FundWalletProps {
  walletId: string;
  walletAddress: string;
  onComplete: () => void;
  onCancel: () => void;
}

export function FundWallet({ walletId, walletAddress, onComplete, onCancel }: FundWalletProps) {
  const { addPendingOperation } = useApp();
  const { address: externalAddress, isConnected } = useAccount();
  const { disconnect } = useDisconnect();

  const [chain, setChain] = useState<SupportedChain>('ethereum');
  const [amount, setAmount] = useState('');
  const [isDepositing, setIsDepositing] = useState(false);
  const [error, setError] = useState('');

  const handleDeposit = async () => {
    if (!externalAddress || !amount) return;

    setIsDepositing(true);
    setError('');

    try {
      const provider = createRailgunProvider();
      await provider.init(chain);

      const result = await provider.deposit({
        chain,
        amount,
        token: 'ETH',
        fromAddress: externalAddress,
      });

      const operation: PendingOperation = {
        id: result.operationId,
        walletId,
        chain,
        amount,
        token: 'ETH',
        status: 'shielded',
        depositTxHash: result.txHash,
        railgunNote: result.railgunNote,
        depositedAt: result.depositedAt,
        minWithdrawAt: result.minWithdrawAt,
      };

      await addPendingOperation(operation);

      // Disconnect MetaMask — no external wallet data stored
      disconnect();

      onComplete();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Deposit failed');
    } finally {
      setIsDepositing(false);
    }
  };

  return (
    <Card className="max-w-md mx-auto">
      <CardHeader>
        <CardTitle>Fund Anonymously</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="rounded-md bg-yellow-500/10 border border-yellow-500/20 p-3 text-sm text-yellow-200">
          Make sure you remember your master password. If you lose access to the vault, funds in the pool will be lost forever.
        </div>

        <div className="text-sm text-muted-foreground">
          Ledger: <span className="font-mono">{walletAddress.slice(0, 10)}...{walletAddress.slice(-6)}</span>
        </div>

        {/* Step 1: Connect MetaMask */}
        <div className="space-y-2">
          <label className="text-sm font-medium">External Wallet</label>
          <ConnectWallet />
        </div>

        {isConnected && (
          <>
            {/* Step 2: Select chain */}
            <div className="space-y-2">
              <label className="text-sm font-medium">Chain</label>
              <div className="flex gap-2">
                <Button
                  variant={chain === 'ethereum' ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setChain('ethereum')}
                >
                  Ethereum
                </Button>
                <Button
                  variant={chain === 'arbitrum' ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setChain('arbitrum')}
                >
                  Arbitrum
                </Button>
              </div>
            </div>

            {/* Step 3: Enter amount */}
            <div className="space-y-2">
              <label className="text-sm font-medium">Amount (ETH)</label>
              <Input
                type="number"
                step="0.001"
                min="0"
                placeholder="0.1"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
              />
            </div>

            {error && (
              <p className="text-sm text-red-400">{error}</p>
            )}

            {/* Step 4: Deposit */}
            <Button
              className="w-full"
              onClick={handleDeposit}
              disabled={isDepositing || !amount || parseFloat(amount) <= 0}
            >
              {isDepositing ? 'Depositing...' : `Deposit ${amount || '0'} ETH to Privacy Pool`}
            </Button>
          </>
        )}

        <Button variant="ghost" className="w-full" onClick={onCancel}>
          Cancel
        </Button>
      </CardContent>
    </Card>
  );
}
