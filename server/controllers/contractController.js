
const { ethers } = require('ethers');
const {
  getProvider,
  getRealEstateContract,
  getEscrowContract,
} = require('../services/blockchainService');

function parseTokenId(value) {
  if (!/^\d+$/.test(String(value))) {
    throw new Error('Invalid token ID');
  }

  return ethers.BigNumber.from(value);
}

function handleError(res, error) {
  if (error.message === 'Invalid token ID') {
    return res.status(400).json({ error: error.message });
  }

  console.error('Contract operation failed:', error);

  return res.status(502).json({
    error: 'Unable to complete blockchain request',
  });
}

exports.getNetwork = async (req, res) => {
  try {
    const provider = getProvider();
    const network = await provider.getNetwork();
    const blockNumber = await provider.getBlockNumber();

    res.json({
      chainId: network.chainId,
      name: network.name,
      blockNumber,
    });
  } catch (error) {
    handleError(res, error);
  }
};

exports.getTotalSupply = async (req, res) => {
  try {
    const contract = getRealEstateContract();
    const totalSupply = await contract.totalSupply();

    res.json({
      totalSupply: totalSupply.toString(),
    });
  } catch (error) {
    handleError(res, error);
  }
};

exports.getPropertyToken = async (req, res) => {
  try {
    const tokenId = parseTokenId(req.params.tokenId);
    const contract = getRealEstateContract();

    const [owner, tokenURI] = await Promise.all([
      contract.ownerOf(tokenId),
      contract.tokenURI(tokenId),
    ]);

    res.json({
      tokenId: tokenId.toString(),
      owner,
      tokenURI,
    });
  } catch (error) {
    handleError(res, error);
  }
};

exports.getEscrowDetails = async (req, res) => {
  try {
    const tokenId = parseTokenId(req.params.tokenId);
    const contract = getEscrowContract();

    const [
      isListed,
      purchasePrice,
      escrowAmount,
      buyer,
      inspectionPassed,
    ] = await Promise.all([
      contract.isListed(tokenId),
      contract.purchasePrice(tokenId),
      contract.escrowAmount(tokenId),
      contract.buyer(tokenId),
      contract.inspectionPassed(tokenId),
    ]);

    res.json({
      tokenId: tokenId.toString(),
      isListed,
      purchasePriceWei: purchasePrice.toString(),
      escrowAmountWei: escrowAmount.toString(),
      buyer,
      inspectionPassed,
    });
  } catch (error) {
    handleError(res, error);
  }
};

exports.prepareDeposit = async (req, res) => {
  try {
    const tokenId = parseTokenId(req.body.tokenId);
    const from = req.body.from;

    if (!ethers.utils.isAddress(from)) {
      return res.status(400).json({
        error: 'Invalid wallet address',
      });
    }

    const contract = getEscrowContract();

    const [isListed, buyer, amount, network] =
      await Promise.all([
        contract.isListed(tokenId),
        contract.buyer(tokenId),
        contract.escrowAmount(tokenId),
        getProvider().getNetwork(),
      ]);

    if (!isListed) {
      return res.status(409).json({
        error: 'Property is not listed',
      });
    }

    if (buyer.toLowerCase() !== from.toLowerCase()) {
      return res.status(403).json({
        error: 'Wallet is not the designated buyer',
      });
    }

    const transaction =
      await contract.populateTransaction.depositEarnest(
        tokenId,
        { value: amount }
      );

    res.json({
      chainId: network.chainId,
      to: transaction.to,
      data: transaction.data,
      value: amount.toHexString(),
    });
  } catch (error) {
    handleError(res, error);
  }
};
