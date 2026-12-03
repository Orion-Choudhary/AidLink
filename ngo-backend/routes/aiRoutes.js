// routes/aiRoutes.js
const express = require('express');
const multer = require('multer');
const router = express.Router();
const aiController = require('../controllers/aiController');
const { verifyNgo } = require('../middleware/authMiddleware');

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
});

// #1 Receipt OCR & Audit
router.post('/receipt/extract', verifyNgo, upload.single('receipt'), aiController.extractReceipt);
router.post('/expenses/:expenseId/audit', verifyNgo, upload.single('receipt'), aiController.auditExpenseReceipt);

// #3 Campaign Update & Impact Report Synthesizer
router.post('/campaigns/:id/draft-content', verifyNgo, aiController.draftCampaignContent);

// #4a Admin NGO KYC Copilot (AdminDashboard uses same open admin route pattern as /auth/admin/*)
router.post('/admin/verify-ngo/:id', aiController.verifyNgoKyc);

// #4b Smart Volunteer & Service-Offer Fit Ranker
router.post('/volunteers/rank', verifyNgo, aiController.rankVolunteers);

module.exports = router;
