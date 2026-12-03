const pool = require('../config/db');
const jwt = require('jsonwebtoken');
const { sendServiceOfferEmail } = require('../services/emailService');

exports.getNgoProfile = async (req, res) => {
  try {
    const ngoId = req.user.id;
    const result = await pool.query(
      `SELECT 
        id, 
        org_name, 
        contact_name, 
        email, 
        darpan_id, 
        verification_status, 
        created_at,
        registration_cert_path,
        supporting_doc_path
       FROM ngos 
       WHERE id = $1`,
      [ngoId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ msg: 'NGO not found' });
    }

    const ngo = result.rows[0];

    const campaignsResult = await pool.query(
      `SELECT * FROM campaigns WHERE ngo_id = $1 ORDER BY created_at DESC`,
      [ngoId]
    );

    res.json({
      id: ngo.id,
      orgName: ngo.org_name,
      contactName: ngo.contact_name,
      email: ngo.email,
      darpanId: ngo.darpan_id,
      verificationStatus: ngo.verification_status,
      registrationCertPath: ngo.registration_cert_path,
      supportingDocPath: ngo.supporting_doc_path,
      createdAt: ngo.created_at,
      campaigns: campaignsResult.rows
    });
  } catch (err) {
    console.error('Error fetching NGO profile:', err.message);
    res.status(500).send('Server Error');
  }
};

exports.getNgoDonations = async (req, res) => {
  try {
    const ngoId = req.user.id;
    const result = await pool.query(
      `SELECT d.*, c.name as campaign_name, c.disaster, c.region
       FROM donations d
       LEFT JOIN campaigns c ON d.campaign_id = c.id
       WHERE d.ngo_id = $1 OR c.ngo_id = $1
       ORDER BY d.date DESC`,
      [ngoId]
    );
    res.json(result.rows);
  } catch (err) {
    console.error('Error fetching NGO donations:', err.message);
    res.status(500).json({ error: 'Server error loading NGO donations.' });
  }
};

exports.getNgoDirectory = async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT 
        n.id,
        n.org_name,
        n.contact_name,
        n.email,
        n.darpan_id,
        n.verification_status,
        n.short_name,
        n.hq,
        n.founded,
        n.tagline,
        n.reg_type,
        n.pan,
        n.fcra,
        n.status_80g,
        n.sectors,
        n.team,
        n.created_at,
        (
          SELECT COALESCE(SUM(d.amount), 0)::numeric 
          FROM donations d 
          LEFT JOIN campaigns c ON d.campaign_id = c.id 
          WHERE d.ngo_id = n.id OR (d.ngo_id IS NULL AND c.ngo_id = n.id)
        ) AS total_donated,
        (
          SELECT COUNT(d.id)::int 
          FROM donations d 
          LEFT JOIN campaigns c ON d.campaign_id = c.id 
          WHERE d.ngo_id = n.id OR (d.ngo_id IS NULL AND c.ngo_id = n.id)
        ) AS donations_count,
        (
          SELECT COALESCE(SUM(e.amount), 0)::numeric 
          FROM expenses e 
          JOIN campaigns c ON e.campaign_id = c.id 
          WHERE c.ngo_id = n.id
        ) AS total_used,
        (
          SELECT COUNT(e.id)::int 
          FROM expenses e 
          JOIN campaigns c ON e.campaign_id = c.id 
          WHERE c.ngo_id = n.id
        ) AS expenses_count,
        (
          SELECT COUNT(ev.id)::int 
          FROM evidence ev 
          JOIN campaigns c ON ev.campaign_id = c.id 
          WHERE c.ngo_id = n.id
        ) AS evidence_count,
        (
          SELECT COALESCE(SUM(c.target_households), 0)::int 
          FROM campaigns c 
          WHERE c.ngo_id = n.id
        ) AS target_households,
        (
          SELECT COALESCE(json_agg(json_build_object('category', cat.category, 'total', cat.total)), '[]') 
          FROM (
            SELECT e.category, SUM(e.amount)::numeric as total 
            FROM expenses e 
            JOIN campaigns c ON e.campaign_id = c.id 
            WHERE c.ngo_id = n.id 
            GROUP BY e.category 
            ORDER BY total DESC
          ) cat
        ) AS expense_categories,
        (
          SELECT COALESCE(json_agg(
            json_build_object(
              'id', c.id,
              'name', c.name,
              'disaster', c.disaster,
              'region', c.region,
              'status', c.status,
              'progress', c.progress,
              'isUrgent', c.is_urgent,
              'targetHouseholds', c.target_households,
              'householdsReached', COALESCE((c.beneficiaries->>'householdsReached')::int, 0),
              'individualsReached', COALESCE((c.beneficiaries->>'individualsReached')::int, 0)
            ) ORDER BY c.created_at DESC
          ), '[]')
          FROM campaigns c
          WHERE c.ngo_id = n.id AND (c.status = 'active' OR c.status IS NULL)
        ) AS active_campaigns,
        (
          SELECT COUNT(*)::int
          FROM campaigns c
          WHERE c.ngo_id = n.id
        ) AS total_campaigns_count,
        (
          SELECT COALESCE(SUM((c.beneficiaries->>'householdsReached')::int), 0)::int
          FROM campaigns c
          WHERE c.ngo_id = n.id
        ) AS total_households_reached,
        (
          SELECT COALESCE(json_agg(
            json_build_object(
              'id', w.id,
              'title', w.title,
              'city', w.city,
              'date', w.date,
              'time', w.time,
              'location', w.location,
              'targetCapacity', w.target_capacity,
              'registeredCount', w.registered_count,
              'formUrl', w.form_url
            ) ORDER BY w.created_at DESC
          ), '[]')
          FROM workshops w
          WHERE w.ngo_id = n.id
        ) AS workshops
      FROM ngos n
      WHERE n.verification_status = 'APPROVED'
      ORDER BY n.id ASC;
    `);

    const directory = result.rows.map(row => {
      const activeCampaigns = row.active_campaigns || [];
      const regions = [...new Set(activeCampaigns.map(c => c.region).filter(Boolean))];
      if (row.hq && !regions.includes(row.hq)) {
        regions.unshift(row.hq);
      }

      const sectors = Array.isArray(row.sectors) && row.sectors.length > 0
        ? row.sectors
        : ['Disaster Relief', 'Emergency Aid', 'Community Rehabilitation'];

      const totalDonated = parseFloat(row.total_donated) || 0;
      const totalUsed = parseFloat(row.total_used) || 0;
      const utilizationRate = totalDonated > 0 ? Math.round((totalUsed / totalDonated) * 100) : 0;

      return {
        id: row.id,
        name: row.org_name,
        shortName: row.short_name || (row.org_name ? row.org_name.substring(0, 3).toUpperCase() : 'NGO'),
        contactName: row.contact_name,
        email: row.email,
        darpanId: row.darpan_id,
        hq: row.hq || 'India',
        founded: row.founded || 2020,
        tagline: row.tagline || 'Community Disaster Relief and Grassroots Humanitarian Response.',
        regType: row.reg_type || 'Registered Non-Profit Society',
        pan: row.pan || 'Verified',
        fcra: row.fcra || 'Registered',
        status80g: row.status_80g || 'Active 80G Certified',
        sectors,
        team: Array.isArray(row.team) && row.team.length > 0 ? row.team : [
          { name: row.contact_name || 'Operations Lead', role: 'Operations & Field Lead', since: '2024' }
        ],
        activeCampaigns,
        campaignsCount: activeCampaigns.length,
        totalCampaignsCount: row.total_campaigns_count || 0,
        totalHouseholdsReached: row.total_households_reached || 0,
        targetHouseholds: row.target_households || 0,
        totalDonated,
        donationsCount: row.donations_count || 0,
        totalUsed,
        expensesCount: row.expenses_count || 0,
        evidenceCount: row.evidence_count || 0,
        utilizationRate,
        expenseCategories: row.expense_categories || [],
        regions,
        workshops: row.workshops || [],
        workshopsCount: (row.workshops || []).length,
        createdAt: row.created_at
      };
    });

    res.json(directory);
  } catch (err) {
    console.error('Error fetching NGO directory:', err.message);
    res.status(500).json({ error: 'Failed to load NGO directory.' });
  }
};

exports.createServiceOffer = async (req, res) => {
  try {
    const ngoId = parseInt(req.params.id, 10);
    if (!Number.isFinite(ngoId)) {
      return res.status(400).json({ error: 'Invalid NGO ID.' });
    }

    const {
      senderName,
      senderEmail,
      senderPhone,
      serviceCategory,
      title,
      description,
      availability,
      preferredCity
    } = req.body;

    if (!senderName?.trim() || !senderEmail?.trim() || !serviceCategory?.trim() || !title?.trim() || !description?.trim()) {
      return res.status(400).json({ error: 'Name, email, category, title, and description are required.' });
    }

    const ngoRes = await pool.query(
      `SELECT id, org_name, email FROM ngos WHERE id = $1 AND verification_status = 'APPROVED'`,
      [ngoId]
    );
    if (ngoRes.rows.length === 0) {
      return res.status(404).json({ error: 'Approved NGO not found.' });
    }
    const ngo = ngoRes.rows[0];

    // Attach supporter_id if a valid supporter Bearer token was sent
    let supporterId = null;
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      try {
        const decoded = jwt.verify(authHeader.split(' ')[1], process.env.JWT_SECRET);
        if (decoded?.role === 'SUPPORTER' && decoded?.id) {
          supporterId = decoded.id;
        }
      } catch (_) {
        // Public submission continues even if token is absent/expired
      }
    }

    const insertRes = await pool.query(
      `INSERT INTO ngo_service_offers (
        ngo_id, supporter_id, sender_name, sender_email, sender_phone,
        service_category, title, description, availability, preferred_city
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
      RETURNING *`,
      [
        ngoId,
        supporterId,
        senderName.trim(),
        senderEmail.trim(),
        senderPhone ? senderPhone.trim() : null,
        serviceCategory.trim(),
        title.trim(),
        description.trim(),
        availability ? availability.trim() : null,
        preferredCity ? preferredCity.trim() : null
      ]
    );

    const offer = insertRes.rows[0];

    // Non-blocking email notification to the NGO
    sendServiceOfferEmail({
      toEmail: ngo.email,
      subject: `New Service Offer for ${ngo.org_name}: ${offer.title}`,
      heading: `${offer.sender_name} offered a skill / camp service`,
      bodyLines: [
        `<strong>Category:</strong> ${offer.service_category}`,
        `<strong>Title:</strong> ${offer.title}`,
        `<strong>Details:</strong> ${offer.description}`,
        offer.availability ? `<strong>Availability:</strong> ${offer.availability}` : '',
        offer.preferred_city ? `<strong>Preferred City:</strong> ${offer.preferred_city}` : '',
        `<strong>Contact:</strong> ${offer.sender_email}${offer.sender_phone ? ' · ' + offer.sender_phone : ''}`,
        `Log in to your AidLink NGO Dashboard → Volunteers to accept or respond.`
      ].filter(Boolean)
    });

    res.status(201).json({
      message: 'Service offer submitted to NGO.',
      offer
    });
  } catch (err) {
    console.error('Error creating service offer:', err.message);
    res.status(500).json({ error: 'Failed to submit service offer.' });
  }
};

exports.getNgoServiceOffers = async (req, res) => {
  try {
    const ngoId = req.user.id;
    const result = await pool.query(
      `SELECT * FROM ngo_service_offers WHERE ngo_id = $1 ORDER BY created_at DESC`,
      [ngoId]
    );
    res.json(result.rows);
  } catch (err) {
    console.error('Error fetching NGO service offers:', err.message);
    res.status(500).json({ error: 'Failed to load service offers.' });
  }
};

exports.updateServiceOfferStatus = async (req, res) => {
  try {
    const ngoId = req.user.id;
    const offerId = parseInt(req.params.offerId, 10);
    const { status, ngoNote } = req.body;

    if (!['accepted', 'declined', 'pending'].includes(status)) {
      return res.status(400).json({ error: 'Invalid status.' });
    }

    const upd = await pool.query(
      `UPDATE ngo_service_offers
       SET status = $1, ngo_note = COALESCE($2, ngo_note)
       WHERE id = $3 AND ngo_id = $4
       RETURNING *`,
      [status, ngoNote || null, offerId, ngoId]
    );

    if (upd.rows.length === 0) {
      return res.status(404).json({ error: 'Service offer not found.' });
    }

    const offer = upd.rows[0];
    const ngoRes = await pool.query(`SELECT org_name FROM ngos WHERE id = $1`, [ngoId]);
    const orgName = ngoRes.rows[0]?.org_name || 'Partner NGO';

    if (status === 'accepted' || status === 'declined') {
      sendServiceOfferEmail({
        toEmail: offer.sender_email,
        subject: `${orgName} ${status} your service offer: ${offer.title}`,
        heading: `Your service offer was ${status}`,
        bodyLines: [
          `<strong>Organization:</strong> ${orgName}`,
          `<strong>Offer:</strong> ${offer.title} (${offer.service_category})`,
          offer.ngo_note ? `<strong>Note from NGO:</strong> ${offer.ngo_note}` : ''
        ].filter(Boolean)
      });
    }

    res.json(offer);
  } catch (err) {
    console.error('Error updating service offer:', err.message);
    res.status(500).json({ error: 'Failed to update service offer.' });
  }
};
