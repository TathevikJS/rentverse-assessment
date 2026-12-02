
const express = require('express');
const controller = require('../controllers/contractController');

const router = express.Router();

router.get('/network', controller.getNetwork);
router.get('/total-supply', controller.getTotalSupply);
router.get('/tokens/:tokenId', controller.getPropertyToken);
router.get('/escrow/:tokenId', controller.getEscrowDetails);

router.post('/transactions/deposit', controller.prepareDeposit);

module.exports = router;
