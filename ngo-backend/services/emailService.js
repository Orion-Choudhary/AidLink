const nodemailer = require('nodemailer');

let cachedTransporter = null;

/**
 * Initialize and return a pooled Nodemailer transporter.
 * Supports:
 *  1. Production / Custom / Gmail SMTP (host, port, secure, user, pass)
 *  2. Automated Ethereal Email test account fallback if SMTP_USER is not configured.
 */
const getTransporter = async () => {
  if (cachedTransporter) return cachedTransporter;

  const host = process.env.SMTP_HOST || 'smtp.gmail.com';
  const port = Number(process.env.SMTP_PORT) || 465;
  const secure = process.env.SMTP_SECURE === 'true' || port === 465;
  const user = process.env.SMTP_USER?.trim();
  const pass = process.env.SMTP_PASS?.trim();

  if (user && pass) {
    cachedTransporter = nodemailer.createTransport({
      host,
      port,
      secure,
      pool: process.env.SMTP_POOL !== 'false',
      maxConnections: Number(process.env.SMTP_MAX_CONNECTIONS) || 5,
      maxMessages: 100,
      rateDelta: 1000,
      rateLimit: Number(process.env.SMTP_RATE_LIMIT) || 5,
      auth: { user, pass }
    });

    console.log(`📡 [Nodemailer] Transporter created using SMTP (${host}:${port}, user: ${user})`);
    
    // Non-blocking connection verification
    cachedTransporter.verify((err) => {
      if (err) {
        console.warn(`⚠️ [Nodemailer] SMTP verification failed for ${user}:`, err.message);
      } else {
        console.log(`✅ [Nodemailer] SMTP server connected and ready to send.`);
      }
    });

    return cachedTransporter;
  }

  // Graceful Local Fallback: Ethereal test account for offline / zero-config testing
  console.warn('⚠️ [Nodemailer] SMTP_USER or SMTP_PASS not set in environment.');
  console.log('🧪 [Nodemailer] Generating ephemeral Ethereal test account for simulation...');
  try {
    const testAccount = await nodemailer.createTestAccount();
    cachedTransporter = nodemailer.createTransport({
      host: testAccount.smtp.host,
      port: testAccount.smtp.port,
      secure: testAccount.smtp.secure,
      auth: {
        user: testAccount.user,
        pass: testAccount.pass
      }
    });
    cachedTransporter.isEthereal = true;
    console.log(`🧪 [Nodemailer] Ethereal test account ready: ${testAccount.user}`);
    return cachedTransporter;
  } catch (err) {
    console.error('❌ [Nodemailer] Failed to create Ethereal test account:', err.message);
    return null;
  }
};

const getFromEmail = () => {
  return process.env.SMTP_FROM || process.env.SMTP_USER || 'AidLink Emergency Alert <no-reply@aidlink.org>';
};

const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:5173';

/**
 * Generate a high-urgency, modern responsive HTML template for emergency volunteer alerts.
 */
const generateUrgentAlertTemplate = ({ campaign, volunteerName, ngoName }) => {
  const campaignTitle = campaign.name || 'Emergency Relief Operation';
  const disaster = campaign.disaster || 'Critical Disaster';
  const region = campaign.region || 'Impacted Area';
  const objective = campaign.objective || 'Immediate community assistance and relief deployment needed.';
  const households = campaign.target_households ? Number(campaign.target_households).toLocaleString() : 'N/A';
  const orgName = ngoName || 'AidLink Partner NGO';
  const campaignUrl = `${FRONTEND_URL}/campaigns`;

  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>URGENT: AidLink Emergency Deployment</title>
</head>
<body style="margin: 0; padding: 0; background-color: #f1f5f9; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #1e293b;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color: #f1f5f9; padding: 32px 16px;">
    <tr>
      <td align="center">
        <!-- Main Card -->
        <table role="presentation" width="100%" style="max-width: 600px; background-color: #ffffff; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 12px rgba(0, 0, 0, 0.08); border: 1px solid #e2e8f0;" cellspacing="0" cellpadding="0">
          
          <!-- Emergency Banner -->
          <tr>
            <td style="background-color: #dc2626; padding: 18px 24px; text-align: center;">
              <span style="display: inline-block; background-color: #991b1b; color: #ffffff; font-size: 11px; font-weight: 700; letter-spacing: 1.5px; text-transform: uppercase; padding: 4px 10px; border-radius: 9999px; margin-bottom: 6px;">
                🚨 High-Priority Emergency
              </span>
              <h1 style="color: #ffffff; margin: 6px 0 0 0; font-size: 20px; font-weight: 800; letter-spacing: -0.5px;">
                URGENT VOLUNTEER MOBILIZATION
              </h1>
            </td>
          </tr>

          <!-- Content Body -->
          <tr>
            <td style="padding: 28px 28px 20px 28px;">
              <p style="font-size: 15px; line-height: 24px; margin: 0 0 16px 0; color: #334155;">
                Hello <strong>${volunteerName || 'Volunteer'}</strong>,
              </p>
              <p style="font-size: 15px; line-height: 24px; margin: 0 0 24px 0; color: #334155;">
                An urgent emergency campaign has just been published by <strong>${orgName}</strong> on AidLink. Fast ground mobilization is required to deliver critical relief supplies and on-site support to affected families.
              </p>

              <!-- Campaign Card Highlight -->
              <table role="presentation" width="100%" style="background-color: #fef2f2; border: 1px solid #fecaca; border-radius: 8px; margin-bottom: 24px;" cellspacing="0" cellpadding="16">
                <tr>
                  <td>
                    <h2 style="font-size: 17px; font-weight: 700; color: #991b1b; margin: 0 0 12px 0;">
                      ${campaignTitle}
                    </h2>
                    
                    <table role="presentation" width="100%" cellspacing="0" cellpadding="4" style="font-size: 14px; color: #475569;">
                      <tr>
                        <td width="35%" style="font-weight: 600; color: #64748b;">Disaster Type:</td>
                        <td style="font-weight: 700; color: #b91c1c;">${disaster}</td>
                      </tr>
                      <tr>
                        <td style="font-weight: 600; color: #64748b;">Target Location:</td>
                        <td style="font-weight: 600; color: #0f172a;">${region}</td>
                      </tr>
                      <tr>
                        <td style="font-weight: 600; color: #64748b;">Target Reach:</td>
                        <td style="font-weight: 600; color: #0f172a;">${households} Households</td>
                      </tr>
                      <tr>
                        <td style="font-weight: 600; color: #64748b;">Organized By:</td>
                        <td style="font-weight: 600; color: #0f172a;">${orgName}</td>
                      </tr>
                    </table>

                    <div style="margin-top: 14px; padding-top: 12px; border-top: 1px dashed #fca5a5; font-size: 13px; line-height: 20px; color: #4b5563;">
                      <strong>Objective:</strong> ${objective}
                    </div>
                  </td>
                </tr>
              </table>

              <!-- Call to Action Button -->
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin: 28px 0;">
                <tr>
                  <td align="center">
                    <a href="${campaignUrl}" style="display: inline-block; background-color: #059669; color: #ffffff; font-size: 15px; font-weight: 700; text-decoration: none; padding: 14px 32px; border-radius: 8px; box-shadow: 0 3px 8px rgba(5, 150, 105, 0.35);">
                      Respond & Mobilize on AidLink →
                    </a>
                  </td>
                </tr>
              </table>

              <p style="font-size: 13px; line-height: 20px; color: #64748b; margin: 0 0 10px 0; text-align: center;">
                If you are available to assist with logistics, medical aid, supplies, or on-ground coordination, please access your dashboard immediately.
              </p>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="background-color: #f8fafc; padding: 20px 28px; border-top: 1px solid #e2e8f0; font-size: 12px; color: #94a3b8; text-align: center;">
              <p style="margin: 0 0 6px 0;">
                You received this high-priority alert because you are registered as a volunteer with <strong>AidLink</strong>.
              </p>
              <p style="margin: 0;">
                AidLink Disaster Response Network • Together for Immediate Relief
              </p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>
  `;
};

/**
 * Generate plain text fallback for accessibility and spam reduction.
 */
const generatePlainTextAlert = ({ campaign, volunteerName, ngoName }) => {
  const campaignTitle = campaign.name || 'Emergency Relief Operation';
  const disaster = campaign.disaster || 'Critical Disaster';
  const region = campaign.region || 'Impacted Area';
  const households = campaign.target_households ? Number(campaign.target_households).toLocaleString() : 'N/A';
  const orgName = ngoName || 'AidLink Partner NGO';
  const campaignUrl = `${FRONTEND_URL}/campaigns`;

  return `
[URGENT: AIDLINK EMERGENCY DEPLOYMENT]

Hello ${volunteerName || 'Volunteer'},

An urgent emergency campaign has been published by ${orgName} on AidLink:
Campaign: ${campaignTitle}
Disaster: ${disaster}
Region: ${region}
Target Reach: ${households} Households

Respond and view deployment details: ${campaignUrl}

AidLink Disaster Response Network
`;
};

/**
 * Dispatch urgent campaign notifications to volunteers via Nodemailer.
 * @param {Object} params
 * @param {Object} params.campaign - The campaign data
 * @param {Array} params.volunteers - Array of { id, full_name, email }
 * @param {string} params.ngoName - Name of the NGO publishing the campaign
 */
const sendUrgentCampaignAlert = async ({ campaign, volunteers, ngoName }) => {
  const transporter = await getTransporter();
  if (!transporter) {
    console.warn('⚠️ [Nodemailer] Skipping dispatch: transporter not initialized.');
    return { success: false, reason: 'transporter_not_ready', total: volunteers?.length || 0, sent: 0 };
  }

  if (!volunteers || volunteers.length === 0) {
    console.log('ℹ️ [Nodemailer] No volunteers found to notify.');
    return { success: true, total: 0, sent: 0, results: [] };
  }

  console.log(`🚀 [Nodemailer] Initiating urgent alert broadcast for campaign "${campaign.name}" to ${volunteers.length} volunteer(s)...`);

  const fromAddress = getFromEmail();
  const results = [];

  for (const volunteer of volunteers) {
    const toEmail = volunteer.email?.trim();
    if (!toEmail) continue;

    const htmlContent = generateUrgentAlertTemplate({
      campaign,
      volunteerName: volunteer.full_name,
      ngoName
    });

    const textContent = generatePlainTextAlert({
      campaign,
      volunteerName: volunteer.full_name,
      ngoName
    });

    try {
      const info = await transporter.sendMail({
        from: fromAddress,
        to: toEmail,
        subject: `🚨 [URGENT] AidLink Emergency Alert: ${campaign.name || 'Immediate Relief Needed'} (${campaign.region || 'Emergency'})`,
        text: textContent,
        html: htmlContent
      });

      console.log(`✅ [Nodemailer] Emergency alert sent to ${toEmail}. Message ID: ${info.messageId}`);
      if (transporter.isEthereal) {
        console.log(`🔗 [Nodemailer Test Preview]: ${nodemailer.getTestMessageUrl(info)}`);
      }

      results.push({ email: toEmail, status: 'sent', messageId: info.messageId });
    } catch (err) {
      console.error(`❌ [Nodemailer] Exception sending to ${toEmail}:`, err.message);
      results.push({ email: toEmail, status: 'failed', error: err.message });
    }
  }

  const successCount = results.filter(r => r.status === 'sent').length;
  console.log(`📊 [Nodemailer] Broadcast completed: ${successCount}/${volunteers.length} successfully delivered.`);

  return {
    success: true,
    total: volunteers.length,
    sent: successCount,
    results
  };
};

const sendServiceOfferEmail = async ({ toEmail, subject, heading, bodyLines }) => {
  if (!toEmail) return { success: false, reason: 'no_recipient' };
  try {
    const transporter = await getTransporter();
    if (!transporter) return { success: false, reason: 'no_transporter' };
    const text = [heading, '', ...bodyLines].join('\n');
    const html = `
      <div style="font-family:Inter,Arial,sans-serif;max-width:560px;margin:0 auto;padding:24px;border:1px solid #e2e8f0;border-radius:12px;background:#ffffff;color:#0f172a;">
        <div style="font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:0.06em;color:#0e632d;margin-bottom:8px;">AidLink Service Offer</div>
        <h2 style="margin:0 0 12px 0;font-size:18px;color:#0f172a;">${heading}</h2>
        ${bodyLines.map((l) => `<p style="margin:0 0 8px 0;font-size:14px;line-height:1.5;color:#334155;">${l}</p>`).join('')}
      </div>
    `;
    const info = await transporter.sendMail({
      from: getFromEmail(),
      to: toEmail,
      subject,
      text,
      html
    });
    return { success: true, messageId: info.messageId };
  } catch (err) {
    console.warn('Service offer email failed:', err.message);
    return { success: false, error: err.message };
  }
};

module.exports = {
  getTransporter,
  sendUrgentCampaignAlert,
  generateUrgentAlertTemplate,
  generatePlainTextAlert,
  sendServiceOfferEmail
};
