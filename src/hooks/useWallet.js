
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';
import { ethers } from 'ethers';

const WalletContext = createContext(null);

export function WalletProvider({ children }) {
  const [walletAddress, setWalletAddress] = useState('');
  const [balance, setBalance] = useState('');
  const [network, setNetwork] = useState(null);
  const [error, setError] = useState('');
  const [isConnecting, setIsConnecting] = useState(false);

  const clearWallet = useCallback(() => {
    setWalletAddress('');
    setBalance('');
    setNetwork(null);
  }, []);

  const syncWallet = useCallback(async (address) => {
    const provider = new ethers.providers.Web3Provider(
      window.ethereum
    );

    const [balanceWei, chain] = await Promise.all([
      provider.getBalance(address),
      provider.getNetwork(),
    ]);

    setWalletAddress(address);
    setBalance(ethers.utils.formatEther(balanceWei));
    setNetwork(chain.chainId);
  }, []);

  const connectWallet = useCallback(async () => {
    if (!window.ethereum) {
      setError('Please install MetaMask to connect.');
      return;
    }

    setIsConnecting(true);
    setError('');

    try {
      const accounts = await window.ethereum.request({
        method: 'eth_requestAccounts',
      });

      if (accounts.length) {
        await syncWallet(accounts[0]);
      }
    } catch (err) {
      setError(err.message || 'Wallet connection failed.');
    } finally {
      setIsConnecting(false);
    }
  }, [syncWallet]);

  useEffect(() => {
    if (!window.ethereum) return;

    const handleAccountsChanged = (accounts) => {
      if (!accounts.length) {
        clearWallet();
      } else {
        syncWallet(accounts[0]).catch(() => clearWallet());
      }
    };

    const handleChainChanged = () => {
      window.location.reload();
    };

    window.ethereum.on('accountsChanged', handleAccountsChanged);
    window.ethereum.on('chainChanged', handleChainChanged);

    window.ethereum.request({
      method: 'eth_accounts',
    }).then(handleAccountsChanged).catch(() => {});

    return () => {
      window.ethereum.removeListener(
        'accountsChanged',
        handleAccountsChanged
      );
      window.ethereum.removeListener(
        'chainChanged',
        handleChainChanged
      );
    };
  }, [clearWallet, syncWallet]);

  return (
    <WalletContext.Provider value={{
      connectWallet,
      walletAddress,
      balance,
      network,
      error,
      isConnecting,
    }}>
      {children}
    </WalletContext.Provider>
  );
}

export function useWallet() {
  const context = useContext(WalletContext);

  if (!context) {
    throw new Error('useWallet must be used within WalletProvider');
  }

  return context;
}
