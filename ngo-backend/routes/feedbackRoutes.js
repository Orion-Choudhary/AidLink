const express = require('express');
const router = express.Router();
const { getFeedback, getMyFeedback, submitFeedback } = require('../controllers/feedbackController');
const { verifyToken, verifySupporter } = require('../middleware/authMiddleware');

router.get('/', verifyToken, getFeedback);
router.get('/my', verifySupporter, getMyFeedback);
router.post('/', verifySupporter, submitFeedback);

module.exports = router;
