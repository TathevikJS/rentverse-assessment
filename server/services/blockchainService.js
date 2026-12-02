
const { ethers } = require('ethers');

const realEstateAbi = [
  'function totalSupply() view returns (uint256)',
  'function ownerOf(uint256 tokenId) view returns (address)',
  'function tokenURI(uint256 tokenId) view returns (string)',
];

const escrowAbi = [
  'function isListed(uint256) view returns (bool)',
  'function purchasePrice(uint256) view returns (uint256)',
  'function escrowAmount(uint256) view returns (uint256)',
  'function buyer(uint256) view returns (address)',
  'function inspectionPassed(uint256) view returns (bool)',
  'function depositEarnest(uint256 tokenId) payable',
];

function getProvider() {
  if (!process.env.BLOCKCHAIN_RPC_URL) {
    throw new Error('Blockchain RPC URL is not configured');
  }

  return new ethers.providers.JsonRpcProvider(
    process.env.BLOCKCHAIN_RPC_URL
  );
}

function getContract(address, abi) {
  if (!address || !ethers.utils.isAddress(address)) {
    throw new Error('Invalid or missing contract address');
  }

  return new ethers.Contract(address, abi, getProvider());
}

function getRealEstateContract() {
  return getContract(
    process.env.REAL_ESTATE_CONTRACT_ADDRESS,
    realEstateAbi
  );
}

function getEscrowContract() {
  return getContract(
    process.env.ESCROW_CONTRACT_ADDRESS,
    escrowAbi
  );
}

module.exports = {
  getProvider,
  getRealEstateContract,
  getEscrowContract,
  escrowAbi,
};
