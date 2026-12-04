const pool = require('../config/db');

// NGO view: all verified feedback across the NGO's campaigns
exports.getFeedback = async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT f.*, c.name as campaign_name
       FROM feedback f
       JOIN campaigns c ON f.campaign_id = c.id
       WHERE c.ngo_id = $1 ORDER BY f.date DESC`,
      [req.user.id]
    );
    res.json(result.rows);
  } catch (err) {
    console.error('Error fetching NGO feedback:', err.message);
    res.status(500).json({ error: 'Server Error' });
  }
};

// Supporter view: participated campaign activities + previously submitted feedback
exports.getMyFeedback = async (req, res) => {
  try {
    const supporterId = req.user.id;
    const sRes = await pool.query(
      'SELECT full_name FROM supporters WHERE id = $1 AND email = $2',
      [supporterId, req.user.email]
    );
    const fullName = sRes.rows[0]?.full_name || '';

    // Campaigns where this supporter has approved/active participation
    const partRes = await pool.query(
      `SELECT v.id AS volunteer_id, v.campaign_id, v.role, v.status,
              c.name AS campaign_name, c.region, n.org_name
       FROM volunteers v
       JOIN campaigns c ON v.campaign_id = c.id
       LEFT JOIN ngos n ON c.ngo_id = n.id
       WHERE (v.supporter_id = $1 OR LOWER(v.name) = LOWER($2))
         AND LOWER(COALESCE(v.status, '')) IN ('active', 'accepted', 'approved', 'completed')
       ORDER BY v.applied_on DESC`,
      [supporterId, fullName]
    );

    const participatedCampaignIds = [...new Set(partRes.rows.map((r) => r.campaign_id))];

    let activities = [];
    if (participatedCampaignIds.length > 0) {
      const actRes = await pool.query(
        `SELECT a.id, a.campaign_id, a.title, a.type, a.activity_date AS date, a.location, a.status,
                c.name AS campaign_name
         FROM activities a
         JOIN campaigns c ON a.campaign_id = c.id
         WHERE a.campaign_id = ANY($1::int[])
         ORDER BY a.activity_date DESC`,
        [participatedCampaignIds]
      );
      activities = actRes.rows;
    }

    const myFbRes = await pool.query(
      `SELECT f.*, c.name AS campaign_name
       FROM feedback f
       LEFT JOIN campaigns c ON f.campaign_id = c.id
       WHERE LOWER(COALESCE(f.name, '')) = LOWER($1)
       ORDER BY f.date DESC`,
      [fullName]
    );

    res.json({
      participatedCampaigns: partRes.rows,
      participatedActivities: activities,
      submittedFeedback: myFbRes.rows,
    });
  } catch (err) {
    console.error('Error loading supporter feedback context:', err.message);
    res.status(500).json({ error: 'Server error loading feedback options.' });
  }
};

// Supporter submission: strictly tied to a campaign/activity the volunteer participated in
exports.submitFeedback = async (req, res) => {
  try {
    const supporterId = req.user.id;
    const { campaignId, activityTitle, comment, dimensions } = req.body;
    const parsedCampaignId = parseInt(campaignId, 10);

    if (!Number.isFinite(parsedCampaignId)) {
      return res.status(400).json({ error: 'Please select a participated campaign or activity.' });
    }
    if (!comment || !String(comment).trim()) {
      return res.status(400).json({ error: 'Feedback comment is required.' });
    }

    const sRes = await pool.query(
      'SELECT full_name FROM supporters WHERE id = $1 AND email = $2',
      [supporterId, req.user.email]
    );
    const fullName = sRes.rows[0]?.full_name || 'Verified Volunteer';

    // Verify approved participation in this campaign
    const checkRes = await pool.query(
      `SELECT id, role FROM volunteers
       WHERE campaign_id = $1
         AND (supporter_id = $2 OR LOWER(name) = LOWER($3))
         AND LOWER(COALESCE(status, '')) IN ('active', 'accepted', 'approved', 'completed')
       LIMIT 1`,
      [parsedCampaignId, supporterId, fullName]
    );

    if (checkRes.rows.length === 0) {
      return res.status(403).json({
        error: 'Feedback can only be submitted for campaigns and activities where your volunteer participation is approved.',
      });
    }

    const sourceLabel = activityTitle
      ? `Volunteer · ${activityTitle}`
      : `Volunteer · ${checkRes.rows[0].role || 'Field Participant'}`;

    const cleanDims =
      dimensions && typeof dimensions === 'object'
        ? dimensions
        : { Coordination: 5, 'Field Safety': 5, 'Resource Readiness': 5 };

    const insertRes = await pool.query(
      `INSERT INTO feedback (campaign_id, name, source, comment, dimensions)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [parsedCampaignId, fullName, sourceLabel, String(comment).trim(), JSON.stringify(cleanDims)]
    );

    const campRes = await pool.query('SELECT name FROM campaigns WHERE id = $1', [parsedCampaignId]);
    res.status(201).json({
      ...insertRes.rows[0],
      campaign_name: campRes.rows[0]?.name || 'Campaign',
    });
  } catch (err) {
    console.error('Error submitting feedback:', err.message);
    res.status(500).json({ error: 'Failed to submit feedback.' });
  }
};
