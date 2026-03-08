import { JsonRpcProvider, formatEther } from 'ethers';
import type { ChainConfig, ChainBalance } from './types';

export const CHAINS: ChainConfig[] = [
  {
    name: 'Ethereum',
    chainId: 1,
    rpcUrl: 'https://eth-mainnet.g.alchemy.com/v2/UrBsk4l8uqp1oQid2tGGtrcKXybIZqbR',
    symbol: 'ETH',
    decimals: 18,
  },
  {
    name: 'Arbitrum',
    chainId: 42161,
    rpcUrl: 'https://arb-mainnet.g.alchemy.com/v2/UrBsk4l8uqp1oQid2tGGtrcKXybIZqbR',
    symbol: 'ETH',
    decimals: 18,
  },
  {
    name: 'Sepolia',
    chainId: 11155111,
    rpcUrl: 'https://eth-sepolia.g.alchemy.com/v2/UrBsk4l8uqp1oQid2tGGtrcKXybIZqbR',
    symbol: 'ETH',
    decimals: 18,
  },
];

export async function getBalance(
  address: string,
  chain: ChainConfig,
): Promise<ChainBalance> {
  const provider = new JsonRpcProvider(chain.rpcUrl);
  const balance = await provider.getBalance(address);

  return {
    chain: chain.name,
    symbol: chain.symbol,
    balance: formatEther(balance),
  };
}

export async function getAllBalances(
  address: string,
): Promise<ChainBalance[]> {
  const results = await Promise.allSettled(
    CHAINS.map((chain) => getBalance(address, chain)),
  );

  return results
    .filter((r): r is PromiseFulfilledResult<ChainBalance> => r.status === 'fulfilled')
    .map((r) => r.value);
}
