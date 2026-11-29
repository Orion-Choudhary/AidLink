require('dotenv').config();
const { sendUrgentCampaignAlert } = require('./services/emailService');

async function sendSelfTest() {
  const targetEmail = process.env.SMTP_USER;
  if (!targetEmail) {
    console.error("No SMTP_USER found in .env");
    return;
  }

  console.log(`Sending live test email to coordinator inbox: ${targetEmail}`);

  const mockCampaign = {
    id: 101,
    name: "Assam Flood Rapid Response 2026",
    disaster: "Severe Monsoon Inundation",
    region: "Barpeta and Nagaon Districts, Assam",
    target_households: 5000,
    objective: "Immediate deployment of mobile medical vans, water purification kits, and dry ration relief."
  };

  const volunteers = [
    {
      id: 1,
      full_name: "AidLink Coordinator",
      email: targetEmail
    }
  ];

  const result = await sendUrgentCampaignAlert({
    campaign: mockCampaign,
    volunteers,
    ngoName: "AidLink Rapid Relief Operations"
  });

  console.log("Dispatch Result:", JSON.stringify(result, null, 2));
}

sendSelfTest().catch(console.error);

