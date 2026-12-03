// scripts/seed_rich.js
const bcrypt = require('bcrypt');
const pool = require('../config/db');

async function seedRichDatabase({ skipPoolEnd = false } = {}) {
  const client = await pool.connect();
  try {
    console.log('Seeding rich, diverse dataset into PostgreSQL...');
    const passwordHash = await bcrypt.hash('DevPass123!', 10);

    await client.query('BEGIN');

    // Clear existing rows cleanly in dependency order so re-running is idempotent
    await client.query(`
      TRUNCATE TABLE
        volunteer_reviews,
        workshops,
        updates,
        audit_logs,
        impact_reports,
        activities,
        feedback,
        resources,
        volunteers,
        evidence,
        expenses,
        donations,
        campaigns,
        supporters,
        ngos
      RESTART IDENTITY CASCADE;
    `);

    // 1. Seed 10 diverse NGOs (8 APPROVED + 2 PENDING)
    const ngosData = [
      {
        orgName: 'Hope Foundation India',
        contactName: 'Ananya Sharma',
        email: 'ngo.hope@aidlink.org',
        darpanId: 'DL/2020/0123456',
        status: 'APPROVED',
        shortName: 'HFI',
        hq: 'New Delhi',
        founded: 2015,
        tagline: 'Rapid flood, urban medical, and educational continuity in North India.',
        regType: 'Public Charitable Trust',
        pan: 'AAATH1234E',
        fcra: 'FCRA-094128',
        status80g: 'Active 80G Certified',
        sectors: ['Disaster Relief', 'Healthcare', 'Education'],
        team: [
          { name: 'Ananya Sharma', role: 'Executive Director', since: '2015' },
          { name: 'Vikram Sen', role: 'Field Operations Head', since: '2018' },
        ],
      },
      {
        orgName: 'Coastal Resilience Collective',
        contactName: 'Karthik Subramanian',
        email: 'ngo.coastal@aidlink.org',
        darpanId: 'TN/2018/0284910',
        status: 'APPROVED',
        shortName: 'CRC',
        hq: 'Chennai',
        founded: 2018,
        tagline: 'Cyclone early-warning, marine rescue, and coastal WASH infrastructure.',
        regType: 'Registered Society',
        pan: 'AAATC4821K',
        fcra: 'FCRA-219044',
        status80g: 'Active 80G Certified',
        sectors: ['Cyclone Relief', 'WASH', 'Marine Rescue'],
        team: [
          { name: 'Karthik Subramanian', role: 'Director', since: '2018' },
          { name: 'Meenakshi Iyer', role: 'WASH Lead', since: '2020' },
        ],
      },
      {
        orgName: 'Himalayan Rapid Response Trust',
        contactName: 'Tenzing Negi',
        email: 'ngo.himalayan@aidlink.org',
        darpanId: 'UK/2017/0419201',
        status: 'APPROVED',
        shortName: 'HRRT',
        hq: 'Dehradun',
        founded: 2017,
        tagline: 'High-altitude landslide rescue, seismic preparedness, and winterization.',
        regType: 'Public Charitable Trust',
        pan: 'AAATH7742M',
        fcra: 'FCRA-338190',
        status80g: 'Active 80G Certified',
        sectors: ['Mountain Rescue', 'Earthquake Relief', 'Winterization'],
        team: [
          { name: 'Tenzing Negi', role: 'Chief Coordinator', since: '2017' },
          { name: 'Dr. Kavita Rawat', role: 'Trauma & Triage Lead', since: '2019' },
        ],
      },
      {
        orgName: 'Deccan Rural Health Mission',
        contactName: 'Dr. Siddharth Kulkarni',
        email: 'ngo.deccan@aidlink.org',
        darpanId: 'MH/2016/0592831',
        status: 'APPROVED',
        shortName: 'DRHM',
        hq: 'Pune',
        founded: 2016,
        tagline: 'Mobile clinical vans, heatwave triage, and rural epidemic response.',
        regType: 'Section 8 Company',
        pan: 'AAACD8823P',
        fcra: 'FCRA-552019',
        status80g: 'Active 80G Certified',
        sectors: ['Medical Aid', 'Mobile Clinics', 'Heatwave Response'],
        team: [
          { name: 'Dr. Siddharth Kulkarni', role: 'Medical Director', since: '2016' },
          { name: 'Neha Deshpande', role: 'Supply Pharmacist', since: '2021' },
        ],
      },
      {
        orgName: 'Sundarbans Mangrove & Relief Alliance',
        contactName: 'Subrata Chatterjee',
        email: 'ngo.sundarbans@aidlink.org',
        darpanId: 'WB/2019/0671234',
        status: 'APPROVED',
        shortName: 'SMRA',
        hq: 'Kolkata',
        founded: 2019,
        tagline: 'Deltaic storm shelter engineering and saline-resilient food security.',
        regType: 'Registered Society',
        pan: 'AAATS9920R',
        fcra: 'FCRA-664201',
        status80g: 'Active 80G Certified',
        sectors: ['Cyclone Relief', 'Shelter', 'Food Security'],
        team: [
          { name: 'Subrata Chatterjee', role: 'Program Lead', since: '2019' },
          { name: 'Rina Das', role: 'Community Mobilizer', since: '2020' },
        ],
      },
      {
        orgName: 'Kutch Shelter & Water Guild',
        contactName: 'Bhavna Jadeja',
        email: 'ngo.kutch@aidlink.org',
        darpanId: 'GJ/2014/0198432',
        status: 'APPROVED',
        shortName: 'KSWG',
        hq: 'Ahmedabad',
        founded: 2014,
        tagline: 'Arid-zone drought mitigation, solar desalination, and resilient housing.',
        regType: 'Public Charitable Trust',
        pan: 'AAATK3419G',
        fcra: 'FCRA-771239',
        status80g: 'Active 80G Certified',
        sectors: ['Drought Mitigation', 'Potable Water', 'Housing'],
        team: [
          { name: 'Bhavna Jadeja', role: 'Managing Trustee', since: '2014' },
          { name: 'Harshvardhan Patel', role: 'Civil Engineer', since: '2018' },
        ],
      },
      {
        orgName: 'Northeast Flood & Logistics Corps',
        contactName: 'Pranjal Bora',
        email: 'ngo.northeast@aidlink.org',
        darpanId: 'AS/2020/0883412',
        status: 'APPROVED',
        shortName: 'NFLC',
        hq: 'Guwahati',
        founded: 2020,
        tagline: 'Amphibious evacuation, riverine supply chains, and flood camp sanitation.',
        regType: 'Registered Society',
        pan: 'AAATN5512A',
        fcra: 'FCRA-884120',
        status80g: 'Active 80G Certified',
        sectors: ['Flood Response', 'Emergency Logistics', 'Boat Evacuation'],
        team: [
          { name: 'Pranjal Bora', role: 'Logistics Commander', since: '2020' },
          { name: 'Dipika Kalita', role: 'Camp Coordinator', since: '2021' },
        ],
      },
      {
        orgName: 'Sahyadri Community Rehabilitation Fund',
        contactName: 'Nandini Rao',
        email: 'ngo.sahyadri@aidlink.org',
        darpanId: 'KA/2018/0774129',
        status: 'APPROVED',
        shortName: 'SCRF',
        hq: 'Bengaluru',
        founded: 2018,
        tagline: 'Post-disaster livelihood recovery, psychosocial care, and solar microgrids.',
        regType: 'Section 8 Company',
        pan: 'AAACS6710B',
        fcra: 'FCRA-992104',
        status80g: 'Active 80G Certified',
        sectors: ['Rehabilitation', 'Livelihoods', 'Clean Energy'],
        team: [
          { name: 'Nandini Rao', role: 'CEO', since: '2018' },
          { name: 'Arjun Menon', role: 'Microgrid Lead', since: '2022' },
        ],
      },
      {
        orgName: 'Seva Relief Network',
        contactName: 'Rohan Verma',
        email: 'ngo.pending@aidlink.org',
        darpanId: 'MH/2023/0654321',
        status: 'PENDING',
        shortName: 'SRN',
        hq: 'Mumbai',
        founded: 2023,
        tagline: 'Urban flood response and community volunteer dispatch.',
        regType: 'Registered Society',
        pan: 'AAATS5678F',
        fcra: 'Pending',
        status80g: 'Applied',
        sectors: ['Emergency Logistics', 'Food Security'],
        team: [{ name: 'Rohan Verma', role: 'Founder', since: '2023' }],
      },
      {
        orgName: 'Aarav Humanitarian Aid Guild',
        contactName: 'Devika Rathore',
        email: 'ngo.aarav@aidlink.org',
        darpanId: 'RJ/2024/0912345',
        status: 'PENDING',
        shortName: 'AHAG',
        hq: 'Jaipur',
        founded: 2024,
        tagline: 'Heatwave hydration kiosks and rural livestock shelter support.',
        regType: 'Public Charitable Trust',
        pan: 'AAATA9102R',
        fcra: 'Pending',
        status80g: 'Applied',
        sectors: ['Heatwave Response', 'Potable Water'],
        team: [{ name: 'Devika Rathore', role: 'Trustee', since: '2024' }],
      },
    ];

    const ngoIds = [];
    for (const n of ngosData) {
      const r = await client.query(
        `INSERT INTO ngos (
          org_name, contact_name, email, password_hash, darpan_id,
          verification_status, role, short_name, hq, founded, tagline,
          reg_type, pan, fcra, status_80g, sectors, verification, team, docs
        ) VALUES ($1,$2,$3,$4,$5,$6,'NGO',$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,'[]'::jsonb)
        RETURNING id, org_name, verification_status`,
        [
          n.orgName,
          n.contactName,
          n.email,
          passwordHash,
          n.darpanId,
          n.status,
          n.shortName,
          n.hq,
          n.founded,
          n.tagline,
          n.regType,
          n.pan,
          n.fcra,
          n.status80g,
          JSON.stringify(n.sectors),
          JSON.stringify({ status: n.status, reviewedBy: n.status === 'APPROVED' ? 'AidLink Admin' : null }),
          JSON.stringify(n.team),
        ]
      );
      ngoIds.push(r.rows[0]);
    }
    const approvedNgos = ngoIds.filter((n) => n.verification_status === 'APPROVED');

    // 2. Seed 12 Supporters across 12 cities
    const supportersData = [
      ['Rahul Mehta', 'utkbusiness21@gmail.com', 'TEST-AADHAAR-101', 'Chandigarh', 'Punjab', ['volunteering', 'logistics', 'goods']],
      ['Priya Patel', 'supporter.priya@aidlink.org', 'TEST-AADHAAR-102', 'Ahmedabad', 'Gujarat', ['volunteering', 'medical']],
      ['Aarav Nair', 'supporter.aarav@aidlink.org', 'TEST-AADHAAR-103', 'Kochi', 'Kerala', ['volunteering', 'boat_rescue']],
      ['Sneha Iyer', 'supporter.sneha@aidlink.org', 'TEST-AADHAAR-104', 'Chennai', 'Tamil Nadu', ['medical', 'volunteering']],
      ['Kabir Roy', 'supporter.kabir@aidlink.org', 'TEST-AADHAAR-105', 'Kolkata', 'West Bengal', ['logistics', 'goods']],
      ['Zoya Khan', 'supporter.zoya@aidlink.org', 'TEST-AADHAAR-106', 'Hyderabad', 'Telangana', ['volunteering', 'coordination']],
      ['Manish Joshi', 'supporter.manish@aidlink.org', 'TEST-AADHAAR-107', 'Dehradun', 'Uttarakhand', ['rescue', 'volunteering']],
      ['Ishita Das', 'supporter.ishita@aidlink.org', 'TEST-AADHAAR-108', 'Guwahati', 'Assam', ['medical', 'logistics']],
      ['Ritesh Verma', 'supporter.ritesh@aidlink.org', 'TEST-AADHAAR-109', 'Pune', 'Maharashtra', ['goods', 'donation']],
      ['Anjali Reddy', 'supporter.anjali@aidlink.org', 'TEST-AADHAAR-110', 'Bengaluru', 'Karnataka', ['coordination', 'volunteering']],
      ['Saurabh Mishra', 'supporter.saurabh@aidlink.org', 'TEST-AADHAAR-111', 'Lucknow', 'Uttar Pradesh', ['logistics', 'volunteering']],
      ['Meera Krishnan', 'supporter.meera@aidlink.org', 'TEST-AADHAAR-112', 'Mumbai', 'Maharashtra', ['donation', 'medical']],
    ];

    const supporterIds = [];
    for (const [name, email, aadhaar, city, state, helpTypes] of supportersData) {
      const r = await client.query(
        `INSERT INTO supporters (full_name, email, password_hash, aadhaar_id, city, state, help_types, role)
         VALUES ($1,$2,$3,$4,$5,$6,$7,'SUPPORTER') RETURNING id, full_name`,
        [name, email, passwordHash, aadhaar, city, state, helpTypes]
      );
      supporterIds.push(r.rows[0]);
    }

    // 3. Seed 16 diverse Campaigns (2 per approved NGO)
    const campaignsSpec = [
      [0, 'Yamuna Floodplain Medical & Ration Drive', 'Floods', 'New Delhi', 'active', 'on_track', 68, true, 1200, 820, 3400, ['East Delhi', 'Shahdara'], '2026-09-14'],
      [0, 'North Bihar Monsoon Evacuation & Kits', 'Floods', 'Patna, Bihar', 'completed', 'ahead', 100, false, 950, 950, 4120, ['Darbhanga', 'Supaul'], '2026-07-02'],
      [1, 'Coromandel Cyclone Early Shelter & WASH', 'Cyclone', 'Chennai, Tamil Nadu', 'active', 'on_track', 74, true, 1600, 1180, 4950, ['Nagapattinam', 'Cuddalore'], '2026-10-08'],
      [1, 'Puducherry Coastal Desalination Units', 'Storm Surge', 'Puducherry', 'active', 'ahead', 82, false, 600, 492, 1980, ['Karaikal', 'Ariyankuppam'], '2026-09-20'],
      [2, 'Chamoli Landslide Corridor Clearance & Aid', 'Landslide', 'Uttarakhand', 'active', 'at_risk', 46, true, 750, 345, 1420, ['Chamoli', 'Joshimath'], '2026-10-22'],
      [2, 'Kinnaur Winterization & Solar Heating Kits', 'Cold Wave', 'Himachal Pradesh', 'active', 'on_track', 61, false, 500, 305, 1190, ['Kinnaur', 'Spiti'], '2026-11-01'],
      [3, 'Vidarbha Heatwave Mobile Triage Clinics', 'Heatwave', 'Nagpur, Maharashtra', 'completed', 'ahead', 100, false, 1400, 1400, 5600, ['Wardha', 'Amravati'], '2026-05-12'],
      [3, 'Konkan Monsoon Epidemic Prevention', 'Floods', 'Ratnagiri, Maharashtra', 'active', 'on_track', 58, false, 900, 522, 2150, ['Chiplun', 'Mahad'], '2026-08-29'],
      [4, 'Sundarbans Delta Cyclone-Proof Shelters', 'Cyclone', 'South 24 Parganas, WB', 'active', 'on_track', 64, true, 1100, 704, 2980, ['Gosaba', 'Sagar Island'], '2026-10-03'],
      [4, 'Hooghly Riverbank Saline-Free Ration Hub', 'Floods', 'Kolkata, West Bengal', 'completed', 'ahead', 100, false, 800, 800, 3300, ['Basirhat', 'Canning'], '2026-06-18'],
      [5, 'Kutch Arid-Zone Potable Water Tankers', 'Drought', 'Bhuj, Gujarat', 'active', 'on_track', 77, false, 1300, 1001, 4350, ['Rapar', 'Lakhpat'], '2026-08-10'],
      [5, 'Banaskantha Seismic-Safe School Repairs', 'Earthquake', 'Gujarat', 'active', 'at_risk', 39, false, 450, 175, 890, ['Palanpur', 'Tharad'], '2026-10-19'],
      [6, 'Brahmaputra Valley Boat Rescue & Relief', 'Floods', 'Guwahati, Assam', 'active', 'on_track', 72, true, 2200, 1584, 6840, ['Jorhat', 'Barpeta', 'Dhemaji'], '2026-09-05'],
      [6, 'Kaziranga Fringe Village Medical Camps', 'Floods', 'Golaghat, Assam', 'active', 'ahead', 88, false, 650, 572, 2410, ['Bokakhat', 'Nagaon'], '2026-09-28'],
      [7, 'Wayanad Landslide Trauma & Livelihood Fund', 'Landslide', 'Wayanad, Kerala', 'active', 'on_track', 69, true, 900, 621, 2540, ['Meppadi', 'Vythiri'], '2026-08-15'],
      [7, 'Coorg Solar Microgrid & School Recovery', 'Floods', 'Kodagu, Karnataka', 'completed', 'ahead', 100, false, 520, 520, 2080, ['Madikeri', 'Virajpet'], '2026-06-04'],
    ];

    const campaignRows = [];
    for (const c of campaignsSpec) {
      const [ngoIdx, name, disaster, region, status, health, progress, urgent, targetHh, reachedHh, reachedInd, districts, startDate] = c;
      const ngoId = approvedNgos[ngoIdx].id;
      const beneficiaries = {
        note: `Verified field distributions across ${districts.join(', ')}.`,
        districts,
        genderSplit: { male: 48, female: 50, other: 2 },
        householdsReached: reachedHh,
        individualsReached: reachedInd,
        vulnerableGroupsCovered: ['Elderly', 'Pregnant & Lactating Mothers', 'Children under 5'],
      };
      const r = await client.query(
        `INSERT INTO campaigns (
          ngo_id, name, disaster, region, status, objective, target_households,
          start_date, health, progress, is_urgent, beneficiaries, last_update_published
        ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,NOW())
        RETURNING id, ngo_id, name, region`,
        [
          ngoId,
          name,
          disaster,
          region,
          status,
          `Deliver audited ${disaster.toLowerCase()} response, medical stabilization, and essential supplies in ${region}.`,
          targetHh,
          startDate,
          health,
          progress,
          urgent,
          JSON.stringify(beneficiaries),
        ]
      );
      campaignRows.push(r.rows[0]);
    }

    // 4. Seed 48 Donations (3 per campaign)
    const donors = ['Tata Relief CSR', 'Infosys Foundation', 'Wipro Cares', 'Aarav Nair', 'Meera Krishnan', 'Ritesh Verma', 'Citizen Relief Pool', 'Global Aid Collective'];
    const methods = ['UPI', 'NEFT', 'Card', 'Corporate CSR', 'Bank Transfer'];
    const purposes = ['Emergency Ration Kits', 'Medical Triage Supplies', 'Clean Water & WASH', 'Boat & Rescue Fuel', 'Tarpaulin & Shelter Kits'];

    let donationCount = 0;
    for (let i = 0; i < campaignRows.length; i++) {
      const camp = campaignRows[i];
      for (let j = 0; j < 3; j++) {
        const amount = 25000 + ((i * 3 + j) % 7) * 35000;
        const daysAgo = (i * 2 + j * 5) % 45;
        await client.query(
          `INSERT INTO donations (campaign_id, ngo_id, donor, amount, purpose, method, date)
           VALUES ($1, $2, $3, $4, $5, $6, NOW() - ($7 || ' days')::interval)`,
          [
            camp.id,
            camp.ngo_id,
            donors[(i + j) % donors.length],
            amount,
            purposes[(i + j) % purposes.length],
            methods[(i + j) % methods.length],
            String(daysAgo),
          ]
        );
        donationCount++;
      }
    }

    // 5. Seed 32 Expenses + 20 Evidence records
    const expenseCategories = ['Food & Rations', 'Medical Supplies', 'Logistics & Transport', 'Water & Sanitation', 'Shelter Materials'];
    const vendors = ['MedPlus Relief Wholesale', 'Bharat Tarpaulin Works', 'AquaPure Mobile Units', 'State Logistics Co-op', 'Annapurna Grain Depot'];
    let expenseCount = 0;
    let evidenceCount = 0;

    for (let i = 0; i < campaignRows.length; i++) {
      const camp = campaignRows[i];
      for (let j = 0; j < 2; j++) {
        const amount = 18000 + ((i + j) % 6) * 28000;
        const expRes = await client.query(
          `INSERT INTO expenses (campaign_id, category, vendor, amount, expense_date, note, status, evidence_linked)
           VALUES ($1, $2, $3, $4, CURRENT_DATE - $5::int, $6, 'verified', true)
           RETURNING id`,
          [
            camp.id,
            expenseCategories[(i + j) % expenseCategories.length],
            vendors[(i + j) % vendors.length],
            amount,
            (i + j * 3) % 30,
            `Batch dispatch #${i + 1}-${j + 1} for ${camp.region}`,
          ]
        );
        expenseCount++;

        if (evidenceCount < 20) {
          await client.query(
            `INSERT INTO evidence (campaign_id, title, document_type, file_path, linked_expense_id, uploaded_by, linked_to)
             VALUES ($1, $2, $3, '/uploads/sample_receipt.pdf', $4, 'Field Finance Officer', $5)`,
            [
              camp.id,
              `GST Invoice & Dispatch Receipt #${expRes.rows[0].id}`,
              j === 0 ? 'Tax Invoice' : 'Delivery Challan',
              expRes.rows[0].id,
              expenseCategories[(i + j) % expenseCategories.length],
            ]
          );
          evidenceCount++;
        }
      }
    }

    // 6. Seed 24 Volunteers + 18 Volunteer Reviews
    const volRoles = [
      'Field Medical & First Aid Lead',
      'Boat Evacuation & Rescue Operator',
      'Supply Chain & Ration Coordinator',
      'Community Kitchen Operations Lead',
      'Emergency Shelter Builder',
    ];
    const skillsPool = [
      ['First Aid', 'Triage', 'Emergency Medicine'],
      ['Swiftwater Rescue', 'Boat Navigation', 'Radio Comms'],
      ['Inventory Audit', 'Last-Mile Logistics', 'Fleet Routing'],
      ['Mass Catering', 'Water Safety', 'Camp Hygiene'],
      ['Tarpaulin Rigging', 'Solar Wiring', 'Carpentry'],
    ];

    const volunteerRows = [];
    for (let i = 0; i < 24; i++) {
      const camp = campaignRows[i % campaignRows.length];
      const sup = supporterIds[i % supporterIds.length];
      const roleIdx = i % volRoles.length;
      const status = i % 6 === 5 ? 'pending' : i % 3 === 0 ? 'completed' : 'approved';
      const hours = status === 'pending' ? 0 : 18 + (i % 7) * 14;

      const vr = await client.query(
        `INSERT INTO volunteers (campaign_id, supporter_id, name, role, skills, hours_logged, status, applied_on)
         VALUES ($1, $2, $3, $4, $5, $6, $7, NOW() - ($8 || ' days')::interval)
         RETURNING id, supporter_id, campaign_id, role`,
        [
          camp.id,
          sup.id,
          sup.full_name,
          volRoles[roleIdx],
          JSON.stringify(skillsPool[roleIdx]),
          hours,
          status,
          String((i * 2) % 35),
        ]
      );
      volunteerRows.push(vr.rows[0]);
    }

    for (let i = 0; i < 18; i++) {
      const v = volunteerRows[i];
      await client.query(
        `INSERT INTO volunteer_reviews (volunteer_id, supporter_id, campaign_id, reviewer_name, reviewer_role, sentiment, rating, headline, comment)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
        [
          v.id,
          v.supporter_id,
          v.campaign_id,
          i % 2 === 0 ? 'Dr. Aris Thorne' : 'Capt. Rakesh Singhal',
          'Field Operations Coordinator',
          i % 5 === 4 ? 'constructive' : 'positive',
          i % 5 === 4 ? 4.3 : 4.9,
          i % 5 === 4 ? 'Strong field stamina; tighten shift handoff logs' : 'Exceptional composure and reliable on-ground execution',
          i % 5 === 4
            ? 'Handled high-volume distribution reliably; submitting end-of-shift tally sheets 30 minutes earlier will streamline overnight audits.'
            : 'Demonstrated disciplined coordination under monsoon conditions and kept beneficiary logs 100% reconciled.',
        ]
      );
    }

    // 7. Seed Resources, Workshops, Feedback, Updates, Activities
    for (let i = 0; i < campaignRows.length; i++) {
      const camp = campaignRows[i];
      await client.query(
        `INSERT INTO resources (campaign_id, name, source, allocated, deployed, unit)
         VALUES
           ($1, 'Family Ration Kits', 'State Civil Supplies', 800, 640, 'kits'),
           ($1, 'Water Purification Tablets', 'WASH Reserve', 5000, 4100, 'tablets')`,
        [camp.id]
      );
      await client.query(
        `INSERT INTO feedback (campaign_id, name, source, comment, dimensions)
         VALUES ($1, 'Local Gram Panchayat Audit', 'Community Desk', 'Timely delivery with transparent muster roll sign-offs.', '{"timeliness": 5, "transparency": 5, "quality": 4.8}'::jsonb)`,
        [camp.id]
      );
      await client.query(
        `INSERT INTO updates (campaign_id, title, body)
         VALUES ($1, $2, $3)`,
        [camp.id, `Field Dispatch Update — ${camp.region}`, `Completed latest round of household verification and supply distribution in ${camp.region}.`]
      );
      await client.query(
        `INSERT INTO activities (campaign_id, title, type, activity_date, location, volunteers_assigned, status, notes)
         VALUES ($1, $2, 'Field Distribution', CURRENT_DATE + 3, $3, 12, 'scheduled', 'Morning convoy briefing at 07:00 IST.')`,
        [camp.id, `Supply Convoy — ${camp.region}`, camp.region]
      );
    }

    const workshopCities = ['New Delhi', 'Chennai', 'Dehradun', 'Pune', 'Kolkata', 'Ahmedabad', 'Guwahati', 'Bengaluru'];
    for (let i = 0; i < approvedNgos.length; i++) {
      await client.query(
        `INSERT INTO workshops (ngo_id, title, description, date, time, location, city, target_capacity, registered_count, form_url)
         VALUES ($1, $2, $3, '2026-12-18', '10:00 AM - 01:00 PM', $4, $5, 60, $6, 'https://forms.gle/ias1vUukwuUW5TCT6')`,
        [
          approvedNgos[i].id,
          `${approvedNgos[i].org_name.split(' ')[0]} Rapid First-Aid & Triage Workshop`,
          'Hands-on community responder training covering trauma stabilization, WASH safety, and digital relief logging.',
          `${workshopCities[i]} Community Center`,
          workshopCities[i],
          24 + i * 3,
        ]
      );
    }

    await client.query('COMMIT');
    console.log(`Seed complete: ${ngoIds.length} NGOs, ${supporterIds.length} Supporters, ${campaignRows.length} Campaigns, ${donationCount} Donations, ${expenseCount} Expenses, ${evidenceCount} Evidence, ${volunteerRows.length} Volunteers.`);
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Seed failed:', err);
    process.exitCode = 1;
  } finally {
    client.release();
    if (!skipPoolEnd) {
      await pool.end();
    }
  }
}

async function seedIfEmpty() {
  try {
    const res = await pool.query('SELECT COUNT(*)::int AS count FROM ngos');
    const count = res.rows[0]?.count ?? 0;
    if (count > 0) {
      console.log(`⏩ Skipping rich seed: database already has ${count} NGO(s).`);
      return false;
    }
    await seedRichDatabase({ skipPoolEnd: true });
    return true;
  } catch (err) {
    console.warn('⚠️ Auto-seed check failed (continuing startup):', err.message);
    return false;
  }
}

if (require.main === module) {
  seedRichDatabase();
}

module.exports = { seedRichDatabase, seedIfEmpty };
