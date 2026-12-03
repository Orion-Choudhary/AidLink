// services/geminiService.js
const { GoogleGenAI } = require('@google/genai');

function getApiKey() {
  const key = (process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || '').trim();
  if (!key) {
    const err = new Error('GEMINI_API_KEY is not configured in backend environment.');
    err.statusCode = 503;
    throw err;
  }
  return key;
}

function getClient(apiVersion) {
  const apiKey = getApiKey();
  const httpOptions = { timeout: 18000 };
  if (apiVersion) httpOptions.apiVersion = apiVersion;
  return new GoogleGenAI({ apiKey, httpOptions });
}

const INTERACTION_MODEL_FALLBACKS = [
  'gemini-3.5-flash-lite',
  'gemini-4-argon',
  'gemini-4-hydrogen',
];

async function createInteractionWithFallback(params) {
  // v1beta unlocks multimodal image/document inputs in Interactions API alongside structured JSON outputs
  const ai = getClient('v1beta');
  let lastErr;
  for (const model of INTERACTION_MODEL_FALLBACKS) {
    try {
      return await ai.interactions.create({ ...params, model });
    } catch (err) {
      lastErr = err;
      const msg = String(err.message || '');
      const retryable =
        err.status === 503 ||
        err.status === 429 ||
        msg.includes('503') ||
        msg.includes('high demand') ||
        msg.includes('UNAVAILABLE') ||
        msg.includes('RESOURCE_EXHAUSTED');
      if (!retryable) throw err;
      console.warn(`[Gemini AI] ${model} unavailable (${msg.slice(0, 80)}), trying fallback...`);
    }
  }
  throw lastErr;
}

function buildMediaContentPart(buffer, mimeType = 'image/jpeg') {
  const base64 = buffer.toString('base64');
  if (mimeType === 'application/pdf') {
    return { type: 'document', data: base64, mime_type: mimeType };
  }
  return { type: 'image', data: base64, mime_type: mimeType };
}

function parseJsonOutput(text) {
  if (!text) return null;
  const cleaned = String(text)
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/```\s*$/i, '')
    .trim();
  return JSON.parse(cleaned);
}

/**
 * 1a. Multimodal Receipt OCR -> Structured JSON for Expense Auto-Fill
 */
async function extractReceiptData(fileBuffer, mimeType) {
  const response = await createInteractionWithFallback({
    input: [
      {
        type: 'text',
        text:
          'Extract expense details from this disaster-relief invoice or receipt. ' +
          'Return vendor name, numeric total amount in INR (numbers only), ISO expense_date (YYYY-MM-DD if visible), ' +
          'closest relief category (one of: Food & Rations, Medical Supplies, Logistics & Transport, Shelter Materials, Water & Sanitation, Field Operations), ' +
          'and a short 1-sentence itemization note.',
      },
      buildMediaContentPart(fileBuffer, mimeType),
    ],
    response_format: {
      type: 'text',
      mime_type: 'application/json',
      schema: {
        type: 'object',
        properties: {
          vendor: { type: 'string' },
          amount: { type: 'number' },
          expense_date: { type: 'string' },
          category: { type: 'string' },
          note: { type: 'string' },
        },
        required: ['vendor', 'amount', 'category', 'note'],
      },
    },
  });

  return parseJsonOutput(response.output_text);
}

/**
 * 1b. Calibrated Receipt Audit Score using gemini-decision-1 (v1beta Decisions API)
 */
async function scoreReceiptAudit({ fileBuffer, mimeType, claimedExpense, campaignName }) {
  const aiBeta = getClient('v1beta');
  const claimContext = [
    `Campaign: ${campaignName || 'Relief Mission'}`,
    `Claimed Vendor: ${claimedExpense?.vendor || 'N/A'}`,
    `Claimed Amount (INR): ${claimedExpense?.amount ?? 'N/A'}`,
    `Claimed Category: ${claimedExpense?.category || 'N/A'}`,
    `Claimed Date: ${claimedExpense?.expense_date || claimedExpense?.date || 'N/A'}`,
    `Claimed Note: ${claimedExpense?.note || 'N/A'}`,
  ].join('\n');

  const decisionRes = await aiBeta.decisions.create({
    model: 'models/gemini-decision-1',
    input: [
      { type: 'text', text: claimContext },
      buildMediaContentPart(fileBuffer, mimeType),
    ],
    questions: {
      isAuthenticMatch: {
        type: 'noul',
        instructions:
          'Does the uploaded receipt/evidence appear to be an authentic, legible relief purchase document matching the claimed vendor, amount, and category?',
        criteria: {
          true_description: 'The document is legible and vendor, amount, and purpose align with the declared expense.',
          false_description: 'The document is unrelated, illegible, altered, or contradicts the declared vendor/amount.',
        },
      },
      matchRubric: {
        type: 'score',
        instructions: 'Score the audit verification confidence between the document and the declared expense.',
        criteria: [
          '0 - Unrelated or unreadable image',
          '1 - Major mismatch in both vendor and amount',
          '2 - Partial match (one key field unclear or slightly off)',
          '3 - Strong match with minor OCR/date ambiguity',
          '4 - Exact verified match across vendor, total amount, and relief category',
        ],
      },
    },
  });

  const matchAns = decisionRes.answers?.matchRubric;
  const authAns = decisionRes.answers?.isAuthenticMatch;
  const scoreOutOf4 = typeof matchAns?.score === 'number' ? matchAns.score : 0;
  const scorePct = Math.round((scoreOutOf4 / 4) * 100);

  let statusLabel = 'Needs Manual Review';
  if (scoreOutOf4 >= 3.2) statusLabel = 'AI Verified Match';
  else if (scoreOutOf4 < 2.0) statusLabel = 'Flagged Mismatch';

  const isAuthenticMatch =
    typeof authAns?.noul === 'number' ? authAns.noul >= 0.5 : scoreOutOf4 >= 2.5;

  return {
    statusLabel,
    auditScore: scorePct,
    rawScore: Number(scoreOutOf4.toFixed(2)),
    confidence: Number((matchAns?.confidence ?? authAns?.confidence ?? 0).toFixed(3)),
    isAuthenticMatch,
    evaluatedAt: new Date().toISOString(),
  };
}

/**
 * 3. Grounded Campaign Field Update & Executive Impact Report Synthesizer
 */
async function synthesizeCampaignContent(campaignContext) {
  const prompt =
    'You are an AidLink humanitarian audit assistant. Using ONLY the verified campaign telemetry JSON below, ' +
    'generate: (1) a concise donor-ready progress update (updateTitle, updateBody) citing real numbers cleanly, and ' +
    '(2) an executive impact summary paragraph (executiveSummary) plus a 1-sentence financial accountability highlight (utilizationHighlight). ' +
    'Never invent numbers, districts, or events absent from the JSON.\n\n' +
    JSON.stringify(campaignContext, null, 2);

  const response = await createInteractionWithFallback({
    input: prompt,
    response_format: {
      type: 'text',
      mime_type: 'application/json',
      schema: {
        type: 'object',
        properties: {
          updateTitle: { type: 'string' },
          updateBody: { type: 'string' },
          reportTitle: { type: 'string' },
          executiveSummary: { type: 'string' },
          utilizationHighlight: { type: 'string' },
        },
        required: ['updateTitle', 'updateBody', 'reportTitle', 'executiveSummary', 'utilizationHighlight'],
      },
    },
  });

  return parseJsonOutput(response.output_text);
}

/**
 * 4a. Admin NGO KYC Verification Copilot (Certificate OCR + Decision Score)
 */
async function verifyNgoKycDocument({ ngo, docs }) {
  const inputParts = [
    {
      type: 'text',
      text:
        `Verify NGO KYC registration documents against the submitted application.\n` +
        `Submitted Org Name: ${ngo.org_name}\n` +
        `Submitted DARPAN ID: ${ngo.darpan_id}\n` +
        `Contact Name: ${ngo.contact_name}\n\n` +
        `Extract visible organization name, registration/DARPAN ID, legibility verdict, and a concise 2-sentence verification recommendation.`,
    },
    ...docs.map((d) => buildMediaContentPart(d.buffer, d.mimeType)),
  ];

  const extractRes = await createInteractionWithFallback({
    input: inputParts,
    response_format: {
      type: 'text',
      mime_type: 'application/json',
      schema: {
        type: 'object',
        properties: {
          extractedOrgName: { type: 'string' },
          extractedDarpanId: { type: 'string' },
          isLegible: { type: 'boolean' },
          orgNameMatches: { type: 'boolean' },
          darpanIdMatches: { type: 'boolean' },
          recommendation: { type: 'string' },
        },
        required: ['extractedOrgName', 'extractedDarpanId', 'isLegible', 'orgNameMatches', 'darpanIdMatches', 'recommendation'],
      },
    },
  });

  const parsed = parseJsonOutput(extractRes.output_text);

  // Calibrated risk score via gemini-decision-1
  const aiBeta = getClient('v1beta');
  const decRes = await aiBeta.decisions.create({
    model: 'models/gemini-decision-1',
    input: inputParts,
    questions: {
      kycReadiness: {
        type: 'score',
        instructions: 'Rate NGO KYC document verification readiness against the submitted application details.',
        criteria: [
          '0 - Unreadable or mismatched documents',
          '1 - Significant discrepancies in org name or ID',
          '2 - Legible document but DARPAN ID missing/unclear',
          '3 - Org details align with minor formatting differences',
          '4 - Clear official certificate matching submitted organization and ID',
        ],
      },
    },
  });

  const score = decRes.answers?.kycReadiness?.score ?? (parsed.orgNameMatches ? 3 : 1);
  return {
    ...parsed,
    readinessScore: Math.round((score / 4) * 100),
    confidence: Number((decRes.answers?.kycReadiness?.confidence ?? 0).toFixed(3)),
    checkedAt: new Date().toISOString(),
  };
}

/**
 * 4b. Smart Volunteer & Service-Offer Fit Ranker
 */
async function rankVolunteersAndOffers({ campaignsSummary, volunteers, serviceOffers }) {
  const response = await createInteractionWithFallback({
    input:
      'Match and score each volunteer application and incoming community service offer against this NGO\'s active disaster campaigns. ' +
      'Return fitScore (0-100), recommendedCampaign (name), and a concise 1-sentence reason for each item.\n\n' +
      JSON.stringify({ campaignsSummary, volunteers, serviceOffers }, null, 2),
    response_format: {
      type: 'text',
      mime_type: 'application/json',
      schema: {
        type: 'object',
        properties: {
          volunteerRankings: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                id: { type: 'number' },
                fitScore: { type: 'number' },
                recommendedCampaign: { type: 'string' },
                reason: { type: 'string' },
              },
              required: ['id', 'fitScore', 'recommendedCampaign', 'reason'],
            },
          },
          offerRankings: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                id: { type: 'number' },
                fitScore: { type: 'number' },
                recommendedCampaign: { type: 'string' },
                reason: { type: 'string' },
              },
              required: ['id', 'fitScore', 'recommendedCampaign', 'reason'],
            },
          },
        },
        required: ['volunteerRankings', 'offerRankings'],
      },
    },
  });

  return parseJsonOutput(response.output_text);
}

module.exports = {
  extractReceiptData,
  scoreReceiptAudit,
  synthesizeCampaignContent,
  verifyNgoKycDocument,
  rankVolunteersAndOffers,
};
