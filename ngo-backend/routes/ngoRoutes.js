const express = require('express');
const router = express.Router();
const {
  getNgoProfile,
  getNgoDonations,
  getNgoDirectory,
  createServiceOffer,
  getNgoServiceOffers,
  updateServiceOfferStatus
} = require('../controllers/ngoController');
const verifyToken = require('../middleware/authMiddleware');
const { verifyNgo } = verifyToken;

// Public NGO Directory & Public Service Offer submission
router.get('/directory', getNgoDirectory);
router.post('/:id/service-offers', createServiceOffer);

// Protected NGO endpoints
router.get('/profile', verifyNgo, getNgoProfile);
router.get('/donations', verifyNgo, getNgoDonations);
router.get('/service-offers', verifyNgo, getNgoServiceOffers);
router.patch('/service-offers/:offerId', verifyNgo, updateServiceOfferStatus);

module.exports = router;


