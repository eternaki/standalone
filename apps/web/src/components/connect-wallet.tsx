'use client';

import { useAccount, useConnect, useDisconnect } from 'wagmi';
import { Button } from '@/components/ui/button';

interface ConnectWalletProps {
  onConnected?: (address: string) => void;
}

export function ConnectWallet({ onConnected }: ConnectWalletProps) {
  const { address, isConnected } = useAccount();
  const { connect, connectors, isPending } = useConnect();
  const { disconnect } = useDisconnect();

  const handleConnect = () => {
    const metaMask = connectors.find((c) => c.id === 'injected');
    if (metaMask) {
      connect(
        { connector: metaMask },
        {
          onSuccess: (data) => {
            onConnected?.(data.accounts[0]);
          },
        },
      );
    }
  };

  if (isConnected && address) {
    return (
      <div className="flex items-center gap-3">
        <span className="text-sm text-muted-foreground font-mono">
          {address.slice(0, 6)}...{address.slice(-4)}
        </span>
        <Button variant="outline" size="sm" onClick={() => disconnect()}>
          Disconnect
        </Button>
      </div>
    );
  }

  return (
    <Button onClick={handleConnect} disabled={isPending}>
      {isPending ? 'Connecting...' : 'Connect MetaMask'}
    </Button>
  );
}
