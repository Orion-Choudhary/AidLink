require('dotenv').config();
const { sendUrgentCampaignAlert, generateUrgentAlertTemplate } = require('./services/emailService');

async function runTest() {
  console.log("=== NODEMAILER EMERGENCY ALERT TEST ===");
  console.log("Environment check:");
  console.log("  SMTP_HOST:", process.env.SMTP_HOST || '(default: smtp.gmail.com)');
  console.log("  SMTP_PORT:", process.env.SMTP_PORT || '(default: 465)');
  console.log("  SMTP_USER:", process.env.SMTP_USER ? `${process.env.SMTP_USER.slice(0, 3)}***` : '(not configured -> using Ethereal fallback)');

  const mockCampaign = {
    id: 999,
    name: "Assam Flood Rapid Response 2026",
    disaster: "Severe Flooding & Inundation",
    region: "Barpeta & Nagaon Districts, Assam",
    target_households: 5000,
    objective: "Emergency distribution of food packets, potable water, and mobile medical relief to marooned villages."
  };

  const mockVolunteers = [
    {
      id: 1,
      full_name: "Rahul Sharma",
      email: "rahul.volunteer@example.com"
    }
  ];

  console.log("\nAttempting dispatch...");
  const result = await sendUrgentCampaignAlert({
    campaign: mockCampaign,
    volunteers: mockVolunteers,
    ngoName: "AidLink Rapid Relief Foundation"
  });

  console.log("\n=== DISPATCH RESULT ===");
  console.log("Success:", result.success);
  console.log("Total:", result.total);
  console.log("Sent:", result.sent);
  console.log("Results details:", JSON.stringify(result.results, null, 2));

  if (result.success && result.sent > 0) {
    console.log("\n✅ Test PASSED: Nodemailer sent emergency alert successfully!");
  } else {
    console.log("\n❌ Test FAILED or skipped.");
  }
}

runTest().catch(console.error);

