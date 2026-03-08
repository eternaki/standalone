'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { getAllBalances } from '@standalone/core';
import type { StandaloneWallet, ChainBalance } from '@standalone/core';
import { useApp } from '@/lib/context';
import { TransferWallet } from './transfer-wallet';
import { FundWallet } from './fund-wallet';
import { FundStatus } from './fund-status';

interface WalletDetailProps {
  wallet: StandaloneWallet;
  onBack: () => void;
}

export function WalletDetail({ wallet, onBack }: WalletDetailProps) {
  const { pendingOperations } = useApp();
  const [balances, setBalances] = useState<ChainBalance[]>([]);
  const [copied, setCopied] = useState(false);
  const [showTransfer, setShowTransfer] = useState(false);
  const [showFunding, setShowFunding] = useState(false);

  const walletOperations = pendingOperations.filter((op) => op.walletId === wallet.id);

  useEffect(() => {
    getAllBalances(wallet.address).then(setBalances);
  }, [wallet.address]);

  const copyAddress = async () => {
    await navigator.clipboard.writeText(wallet.address);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (showFunding) {
    return (
      <FundWallet
        walletId={wallet.id}
        walletAddress={wallet.address}
        onComplete={() => setShowFunding(false)}
        onCancel={() => setShowFunding(false)}
      />
    );
  }

  if (showTransfer) {
    return <TransferWallet wallet={wallet} onBack={() => setShowTransfer(false)} />;
  }

  return (
    <div className="min-h-screen bg-background p-4 max-w-lg mx-auto">
      <Button variant="ghost" onClick={onBack} className="mb-4">
        Back
      </Button>

      <Card>
        <CardHeader>
          <CardTitle className="font-mono text-sm break-all">
            {wallet.address}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <Button variant="outline" className="w-full" onClick={copyAddress}>
            {copied ? 'Copied!' : 'Copy Address'}
          </Button>

          <div className="space-y-2">
            <h3 className="font-medium">Balances</h3>
            {balances.map((b) => (
              <div key={b.chain} className="flex justify-between">
                <span className="text-muted-foreground">{b.chain}</span>
                <span>{parseFloat(b.balance).toFixed(6)} {b.symbol}</span>
              </div>
            ))}
            {balances.length === 0 && (
              <p className="text-sm text-muted-foreground">Loading...</p>
            )}
          </div>

          {wallet.status === 'active' && (
            <>
              <Button className="w-full" onClick={() => setShowTransfer(true)}>
                Transfer Wallet
              </Button>
              <Button variant="outline" className="w-full" onClick={() => setShowFunding(true)}>
                Fund Anonymously
              </Button>
            </>
          )}

          {wallet.status === 'pending-transfer' && (
            <div className="text-sm text-orange-500 font-medium text-center">
              Transfer pending
            </div>
          )}

          {walletOperations.length > 0 && (
            <div className="space-y-3">
              <h3 className="text-sm font-medium">Pending Deposits</h3>
              {walletOperations.map((op) => (
                <FundStatus
                  key={op.id}
                  operation={op}
                  walletAddress={wallet.address}
                  onWithdrawn={() => getAllBalances(wallet.address).then(setBalances)}
                />
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
