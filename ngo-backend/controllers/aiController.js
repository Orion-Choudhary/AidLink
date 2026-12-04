// controllers/aiController.js
const fs = require('fs');
const path = require('path');
const pool = require('../config/db');
const geminiService = require('../services/geminiService');

function inferMimeType(filePath = '') {
  const ext = path.extname(filePath).toLowerCase();
  if (ext === '.pdf') return 'application/pdf';
  if (ext === '.png') return 'image/png';
  if (ext === '.webp') return 'image/webp';
  return 'image/jpeg';
}

function handleAiError(res, err, fallbackMsg) {
  console.error('[Gemini AI]', err.message);
  const status = err.statusCode || 500;
  return res.status(status).json({ error: err.message || fallbackMsg });
}

// #1a Extract vendor/amount/category/date from an uploaded receipt image/PDF
exports.extractReceipt = async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'Receipt image or PDF file is required.' });
  }
  try {
    const extracted = await geminiService.extractReceiptData(req.file.buffer, req.file.mimetype);
    res.json(extracted);
  } catch (err) {
    handleAiError(res, err, 'Failed to extract receipt fields.');
  }
};

// #1b Audit an expense against an uploaded receipt/evidence file via gemini-decision-1
exports.auditExpenseReceipt = async (req, res) => {
  const ngoId = req.user.id;
  const expenseId = parseInt(req.params.expenseId, 10);
  if (!Number.isFinite(expenseId)) {
    return res.status(400).json({ error: 'Invalid expense ID.' });
  }

  try {
    const expRes = await pool.query(
      `SELECT e.*, c.name AS campaign_name, c.ngo_id
       FROM expenses e
       JOIN campaigns c ON e.campaign_id = c.id
       WHERE e.id = $1 AND c.ngo_id = $2`,
      [expenseId, ngoId]
    );
    if (expRes.rows.length === 0) {
      return res.status(404).json({ error: 'Expense not found.' });
    }
    const expense = expRes.rows[0];

    let fileBuffer = req.file?.buffer || null;
    let mimeType = req.file?.mimetype || null;

    // Fallback: inspect linked evidence file on disk if no new file was uploaded
    if (!fileBuffer) {
      const evRes = await pool.query(
        `SELECT file_path FROM evidence WHERE linked_expense_id = $1 OR campaign_id = $2 ORDER BY uploaded_at DESC LIMIT 1`,
        [expenseId, expense.campaign_id]
      );
      const diskPath = evRes.rows[0]?.file_path;
      if (diskPath) {
        const resolved = path.join(__dirname, '..', diskPath.replace(/^\/+/, ''));
        if (fs.existsSync(resolved)) {
          fileBuffer = fs.readFileSync(resolved);
          mimeType = inferMimeType(resolved);
        }
      }
    }

    if (!fileBuffer) {
      return res.status(400).json({ error: 'Upload a receipt image/PDF to run AI audit.' });
    }

    const audit = await geminiService.scoreReceiptAudit({
      fileBuffer,
      mimeType,
      claimedExpense: expense,
      campaignName: expense.campaign_name,
    });

    const nextStatus =
      audit.statusLabel === 'AI Verified Match'
        ? 'verified'
        : audit.statusLabel === 'Flagged Mismatch'
          ? 'flagged'
          : 'declared';

    await pool.query(
      `UPDATE expenses SET ai_audit = $1, status = $2 WHERE id = $3`,
      [JSON.stringify(audit), nextStatus, expenseId]
    );

    await pool.query(
      `INSERT INTO audit_logs (campaign_id, actor, action, detail) VALUES ($1, $2, $3, $4)`,
      [
        expense.campaign_id,
        'AI Receipt Audit',
        `Expense #${expenseId}: ${audit.statusLabel}`,
        `Match Score: ${audit.auditScore}% (Confidence: ${audit.confidence}) for ${expense.vendor}`,
      ]
    );

    res.json({ expenseId, audit });
  } catch (err) {
    handleAiError(res, err, 'Failed to audit receipt.');
  }
};

// #3 Draft executive impact report summary + field update from real campaign SQL telemetry
exports.draftCampaignContent = async (req, res) => {
  const ngoId = req.user.id;
  const campaignId = parseInt(req.params.id, 10);
  if (!Number.isFinite(campaignId)) {
    return res.status(400).json({ error: 'Invalid campaign ID.' });
  }

  try {
    const campRes = await pool.query(
      `SELECT * FROM campaigns WHERE id = $1 AND ngo_id = $2`,
      [campaignId, ngoId]
    );
    if (campRes.rows.length === 0) {
      return res.status(404).json({ error: 'Campaign not found.' });
    }
    const camp = campRes.rows[0];

    const [donRes, expRes, evRes, volRes, actRes, resRes] = await Promise.all([
      pool.query(`SELECT COALESCE(SUM(amount),0)::numeric AS total, COUNT(*)::int AS count FROM donations WHERE campaign_id = $1`, [campaignId]),
      pool.query(`SELECT COALESCE(SUM(amount),0)::numeric AS total, COUNT(*)::int AS count FROM expenses WHERE campaign_id = $1`, [campaignId]),
      pool.query(`SELECT COUNT(*)::int AS count FROM evidence WHERE campaign_id = $1`, [campaignId]),
      pool.query(`SELECT COUNT(*)::int AS count, COALESCE(SUM(hours_logged),0)::int AS hours FROM volunteers WHERE campaign_id = $1`, [campaignId]),
      pool.query(`SELECT title, status, type FROM activities WHERE campaign_id = $1 ORDER BY activity_date DESC LIMIT 5`, [campaignId]),
      pool.query(`SELECT name, allocated, deployed, unit FROM resources WHERE campaign_id = $1`, [campaignId]),
    ]);

    const context = {
      name: camp.name,
      disaster: camp.disaster,
      region: camp.region,
      objective: camp.objective,
      progressPct: camp.progress,
      targetHouseholds: camp.target_households,
      beneficiaries: camp.beneficiaries,
      totalDonationsINR: Number(donRes.rows[0]?.total || 0),
      donationsCount: donRes.rows[0]?.count || 0,
      totalExpensesINR: Number(expRes.rows[0]?.total || 0),
      expensesCount: expRes.rows[0]?.count || 0,
      evidenceCount: evRes.rows[0]?.count || 0,
      volunteersCount: volRes.rows[0]?.count || 0,
      volunteerHours: volRes.rows[0]?.hours || 0,
      recentActivities: actRes.rows,
      resources: resRes.rows,
    };

    const drafted = await geminiService.synthesizeCampaignContent(context);
    res.json(drafted);
  } catch (err) {
    handleAiError(res, err, 'Failed to draft campaign content.');
  }
};

// #4a Admin KYC Verification Copilot on uploaded NGO certificates
exports.verifyNgoKyc = async (req, res) => {
  const ngoId = parseInt(req.params.id, 10);
  if (!Number.isFinite(ngoId)) {
    return res.status(400).json({ error: 'Invalid NGO ID.' });
  }

  try {
    const ngoRes = await pool.query(`SELECT * FROM ngos WHERE id = $1`, [ngoId]);
    if (ngoRes.rows.length === 0) {
      return res.status(404).json({ error: 'NGO not found.' });
    }
    const ngo = ngoRes.rows[0];

    const docs = [];
    for (const relPath of [ngo.registration_cert_path, ngo.supporting_doc_path]) {
      if (!relPath) continue;
      const fullPath = path.join(__dirname, '..', relPath.replace(/^\/+/, ''));
      if (fs.existsSync(fullPath)) {
        docs.push({ buffer: fs.readFileSync(fullPath), mimeType: inferMimeType(fullPath) });
      }
    }

    if (docs.length === 0) {
      return res.status(400).json({ error: 'No uploaded registration documents found on disk for this NGO.' });
    }

    const result = await geminiService.verifyNgoKycDocument({ ngo, docs });
    await pool.query(`UPDATE ngos SET ai_verification = $1 WHERE id = $2`, [JSON.stringify(result), ngoId]);
    res.json({ ngoId, aiVerification: result });
  } catch (err) {
    handleAiError(res, err, 'Failed to run KYC verification.');
  }
};

// #4b Smart Volunteer & Service-Offer Fit Ranker for logged-in NGO
exports.rankVolunteers = async (req, res) => {
  const ngoId = req.user.id;
  try {
    const [campRes, volRes, offerRes] = await Promise.all([
      pool.query(`SELECT id, name, disaster, region, objective FROM campaigns WHERE ngo_id = $1 AND status = 'active'`, [ngoId]),
      pool.query(
        `SELECT v.id, v.name, v.role, v.skills, v.status, c.name AS campaign_name
         FROM volunteers v
         JOIN campaigns c ON v.campaign_id = c.id
         WHERE c.ngo_id = $1
         ORDER BY v.applied_on DESC LIMIT 25`,
        [ngoId]
      ),
      pool.query(
        `SELECT id, sender_name, service_category, title, description, preferred_city, status
         FROM ngo_service_offers
         WHERE ngo_id = $1
         ORDER BY created_at DESC LIMIT 20`,
        [ngoId]
      ),
    ]);

    const ranked = await geminiService.rankVolunteersAndOffers({
      campaignsSummary: campRes.rows,
      volunteers: volRes.rows,
      serviceOffers: offerRes.rows,
    });
    res.json(ranked);
  } catch (err) {
    handleAiError(res, err, 'Failed to rank volunteers and offers.');
  }
};
