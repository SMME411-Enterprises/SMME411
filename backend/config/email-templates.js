// backend/config/email-templates.js

// None of the values these templates interpolate (businessName,
// documentName, levelName, stats.*) were ever escaped -- harmless today
// since the only real caller (backend/routes/email.js's admin preview/
// test routes) only ever passes hardcoded sample strings, but the moment
// any of these are wired to a real business record, an unescaped
// business name containing HTML would inject straight into a real
// outbound email. Mirrors the escapeHtml() already used for this same
// reason in backend/routes/crm.js's campaign-email path.
function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// Shared email skeleton for professional aesthetic layout and responsive styling
const baseLayout = (title, content, preheader = '') => `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${title}</title>
  <style>
    body { font-family: 'Helvetica Neue', Arial, sans-serif; background-color: #0b1329; color: #f1f5f9; margin: 0; padding: 0; -webkit-font-smoothing: antialiased; }
    .wrapper { width: 100%; table-layout: fixed; background-color: #0b1329; padding: 40px 0; }
    .container { max-width: 600px; margin: 0 auto; background-color: #111e3b; border-radius: 16px; border: 1px solid #1e294b; box-shadow: 0 8px 30px rgba(0,0,0,0.3); overflow: hidden; }
    .header { background: linear-gradient(135deg, #4f46e5, #3b82f6); padding: 32px 40px; text-align: center; }
    .logo { font-size: 26px; font-weight: 900; color: #ffffff; letter-spacing: -0.5px; }
    .subtitle { color: #cbd5e1; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 2px; margin-top: 4px; }
    .content-area { padding: 40px; }
    .title { font-size: 20px; font-weight: 800; color: #ffffff; margin-top: 0; margin-bottom: 20px; letter-spacing: -0.3px; }
    .text { color: #94a3b8; font-size: 14px; line-height: 1.6; margin-bottom: 24px; }
    .highlight-box { background-color: #0f172a; border: 1px solid #1e294b; border-radius: 12px; padding: 24px; text-align: center; margin-bottom: 24px; }
    .button-container { text-align: center; margin: 30px 0; }
    .btn { display: inline-block; background-color: #4f46e5; color: #ffffff !important; font-weight: 700; font-size: 13px; text-transform: uppercase; letter-spacing: 1px; padding: 14px 30px; text-decoration: none; border-radius: 8px; box-shadow: 0 4px 12px rgba(79, 70, 229, 0.3); }
    .footer { text-align: center; padding: 30px 40px; background-color: #0d162d; border-top: 1px solid #1e294b; color: #64748b; font-size: 11px; }
    .footer-links a { color: #4f46e5; text-decoration: none; margin: 0 8px; }
    .preheader { display: none; max-height: 0px; overflow: hidden; }
  </style>
</head>
<body>
  ${preheader ? `<span class="preheader">${preheader}</span>` : ''}
  <div class="wrapper">
    <div class="container">
      <div class="header">
        <div class="logo">SMME411</div>
        <div class="subtitle">National SMME Business Operating System</div>
      </div>
      <div class="content-area">
        ${content}
      </div>
      <div class="footer">
        <p>This is an automated operational notification regarding your SMME411 Trade Passport profile.</p>
        <p class="footer-links">
          <a href="https://smme411.biz">Platform Access</a> | 
          <a href="https://smme411.biz/compliance">Trust Centre</a> | 
          <a href="https://smme411.biz/support">Support Helpdesk</a>
        </p>
        <p style="margin-top: 16px; font-size: 10px; color: #475569;">&copy; 2026 SMME411 South Africa. All rights reserved.</p>
      </div>
    </div>
  </div>
</body>
</html>
`;

export const emailTemplates = {
  // OTP Verification Template
  otpVerification: (code) => baseLayout(
    'Verify Your Account',
    `
    <h2 class="title">Secure Your Trade Passport</h2>
    <p class="text">We received a request to verify your identity on SMME411. Please use the secure multi-factor authentication (MFA) passcode listed below to proceed with verification:</p>

    <div class="highlight-box">
      <div style="font-size: 32px; font-weight: 900; color: #38bdf8; letter-spacing: 10px; font-family: monospace;">${escapeHtml(code)}</div>
      <p style="color: #64748b; font-size: 11px; margin-top: 12px; margin-bottom: 0;">This security code will remain valid for exactly 10 minutes.</p>
    </div>
    
    <p class="text">If you did not initiate this request, you can safely ignore this communication. Your account credentials remain fully protected.</p>
    `,
    'Your SMME411 Verification Code'
  ),

  // Welcome / Business Registration
  welcomeBusiness: (businessName) => baseLayout(
    'Welcome to SMME411',
    `
    <h2 class="title" style="color: #34d399;">Welcome to the Digital Ecosystem!</h2>
    <p class="text">Hi and welcome to SMME411! Your business profile, <strong>${escapeHtml(businessName)}</strong>, has been successfully initialized on South Africa's leading Township SMME operating network.</p>

    <p class="text">Your customized dashboard is active, and we have compiled your 30-Day Operational Roadmap to help you build verified business credentials and unlock public/private sector opportunities.</p>

    <div class="button-container">
      <a href="https://smme411.biz/dashboard" class="btn">Access Command Dashboard</a>
    </div>

    <p class="text" style="font-size: 13px; color: #64748b;">Let's work together to build your digital trust, complete your verification checks, and unlock growth triggers.</p>
    `,
    `Your SMME411 profile for ${escapeHtml(businessName)} is active!`
  ),

  // Trust Score Update
  trustScoreUpdate: (businessName, before, after, level) => baseLayout(
    'Trust Score Updated',
    `
    <h2 class="title">National Trust Score Calculated</h2>
    <p class="text">Excellent news! Your national reputation index for <strong>${escapeHtml(businessName)}</strong> has been recalculated after your recent validation checks.</p>

    <div class="highlight-box" style="background-color: rgba(79, 70, 229, 0.1); border-color: rgba(79, 70, 229, 0.3);">
      <div style="font-size: 11px; color: #818cf8; font-weight: 700; text-transform: uppercase;">New Rep Score</div>
      <div style="font-size: 40px; font-weight: 900; color: #ffffff; margin: 10px 0;">
        ${escapeHtml(after)} <span style="font-size: 14px; font-weight: 400; color: #94a3b8;">/ 1000</span>
      </div>
      <div style="font-size: 11px; color: #cbd5e1; font-weight: 600;">LEVEL STATUS: ${escapeHtml(level)}</div>
    </div>

    <p class="text">Your score changed from <strong>${escapeHtml(before)}</strong> to <strong>${escapeHtml(after)}</strong>. Unlocking higher levels improves your business credentials and boosts matching with local corporate supply chains.</p>

    <div class="button-container">
      <a href="https://smme411.biz/trust" class="btn" style="background-color: #10b981; box-shadow: 0 4px 12px rgba(16, 185, 129, 0.3);">Review Trust Credentials</a>
    </div>
    `,
    `Reputation update for ${escapeHtml(businessName)}`
  ),

  // Certificate Issued
  certificateIssued: (businessName, levelName) => baseLayout(
    'Trade Passport Certificate Issued',
    `
    <h2 class="title" style="color: #f59e0b;">Certificate of Trading Integrity Generated</h2>
    <p class="text">Congratulations! Your business, <strong>${escapeHtml(businessName)}</strong>, has successfully unlocked our prestigious <strong>Level ${escapeHtml(levelName)} Certification</strong>.</p>
    
    <p class="text">Your verified Trade Passport and QR verification certificate are fully updated. Large procurers and municipal compliance agents can scan your secure verification badge to inspect your compliance credentials in real time.</p>
    
    <div class="highlight-box">
      <p style="margin: 0; color: #cbd5e1; font-weight: 700; font-size: 15px;">🌟 Gold Standard Verification Active 🌟</p>
    </div>
    
    <div class="button-container">
      <a href="https://smme411.biz/passport" class="btn">Download Verified Certificate</a>
    </div>
    `,
    `Certificate generated for ${escapeHtml(businessName)}`
  ),

  // Funding Application Received
  fundingReceived: (businessName, amount) => baseLayout(
    'Funding Request Received',
    `
    <h2 class="title">Funding Match Requested</h2>
    <p class="text">We have successfully logged your national underwriting file for matching review. Our matching protocol is evaluating micro-finance lenders for your business, <strong>${escapeHtml(businessName)}</strong>.</p>

    <div class="highlight-box">
      <div style="font-size: 11px; color: #94a3b8; font-weight: bold; text-transform: uppercase;">Matching Requested Amount</div>
      <div style="font-size: 28px; font-weight: 900; color: #ffffff; margin-top: 8px;">R ${escapeHtml(amount.toLocaleString('en-ZA'))}</div>
    </div>
    
    <p class="text">Lenders (including sefa, NYDA, and retail micro-underwriters) evaluate profiles based on trust scores, daily bookkeeping records, and age of business operations. We will alert you immediately when a lender accepts your match.</p>
    `,
    'Funding match protocol initialized'
  ),

  // Compliance Action Required
  complianceAlert: (businessName, documentName) => baseLayout(
    'Compliance Update Action Required',
    `
    <h2 class="title" style="color: #ef4444;">Outstanding Compliance Alert</h2>
    <p class="text">We are conducting our monthly national verification check for <strong>${escapeHtml(businessName)}</strong>.</p>

    <p class="text">To maintain your active Silver Verification Badge and ensure your trust rating doesn't degrade, please submit your latest document:</p>

    <div class="highlight-box" style="border-color: rgba(239, 68, 68, 0.3); background-color: rgba(239, 68, 68, 0.05);">
      <div style="color: #f87171; font-weight: 700; font-size: 13px;">⚠️ OUSTANDING RECORD</div>
      <div style="color: #ffffff; font-weight: 800; font-size: 15px; margin-top: 8px;">${escapeHtml(documentName)}</div>
    </div>
    
    <div class="button-container">
      <a href="https://smme411.biz/compliance" class="btn" style="background-color: #ef4444; box-shadow: 0 4px 12px rgba(239, 68, 68, 0.3);">Submit Document Pin</a>
    </div>
    `,
    'Action Required: Outstanding compliance status'
  ),

  // System Alert Escalation -- for a 'critical'-level system_alerts row
  // that's sat unacknowledged past the escalation threshold (see
  // backend/lib/alert-escalation.js). This is the real fallback path when
  // SLACK_WEBHOOK_URL/Twilio aren't configured: a real person gets a real
  // email instead of the alert only ever existing as a DB row nobody is
  // actively watching.
  systemAlertEscalation: (level, title, ageMinutes) => baseLayout(
    `Unacknowledged ${escapeHtml(level)} alert`,
    `
    <h2 class="title" style="color: #ef4444;">Unacknowledged System Alert</h2>
    <p class="text">A <strong>${escapeHtml(level)}</strong>-level alert has been sitting unacknowledged for over ${escapeHtml(String(ageMinutes))} minutes.</p>

    <div class="highlight-box" style="border-color: rgba(239, 68, 68, 0.3); background-color: rgba(239, 68, 68, 0.05);">
      <div style="color: #f87171; font-weight: 700; font-size: 13px;">⚠️ ${escapeHtml(level.toUpperCase())}</div>
      <div style="color: #ffffff; font-weight: 800; font-size: 15px; margin-top: 8px;">${escapeHtml(title)}</div>
    </div>

    <div class="button-container">
      <a href="https://smme411.biz/admin" class="btn" style="background-color: #ef4444; box-shadow: 0 4px 12px rgba(239, 68, 68, 0.3);">Open Admin Centre</a>
    </div>
    `,
    `Unacknowledged ${level} alert: ${title}`
  ),

  // Monthly Performance Summary (External service hybrid model)
  monthlyPerformance: (businessName, stats) => baseLayout(
    'Your Monthly Performance Report',
    `
    <h2 class="title">Your Monthly Performance Summary</h2>
    <p class="text">Hi there! Here is your custom business overview report for the period of <strong>${escapeHtml(stats.period || 'July 2026')}</strong>.</p>

    <div class="highlight-box" style="text-align: left; padding: 30px;">
      <h3 style="margin-top: 0; color: #38bdf8; font-size: 15px; font-weight: bold; border-bottom: 1px solid #1e294b; padding-bottom: 10px;">🌟 TRUST & REPUTATION</h3>
      <table style="width: 100%; border-collapse: collapse; margin-bottom: 20px;">
        <tr>
          <td style="color: #94a3b8; font-size: 13px; py: 8px;">National Trust Score</td>
          <td style="color: #ffffff; font-size: 14px; font-weight: bold; text-align: right;">${escapeHtml(stats.trustScore?.current ?? 742)}</td>
        </tr>
        <tr>
          <td style="color: #94a3b8; font-size: 13px; py: 8px;">Trust Status Level</td>
          <td style="color: #818cf8; font-size: 12px; font-weight: bold; text-align: right; text-transform: uppercase;">${escapeHtml(stats.trustScore?.level || 'SILVER')}</td>
        </tr>
      </table>

      <h3 style="color: #34d399; font-size: 15px; font-weight: bold; border-bottom: 1px solid #1e294b; padding-bottom: 10px; margin-top: 20px;">💼 OPERATIONS SUMMARY</h3>
      <table style="width: 100%; border-collapse: collapse;">
        <tr>
          <td style="color: #94a3b8; font-size: 13px; py: 8px;">Active Staff Count</td>
          <td style="color: #ffffff; font-size: 14px; font-weight: bold; text-align: right;">${escapeHtml(stats.growth?.employees ?? 3)} Employee(s)</td>
        </tr>
        <tr>
          <td style="color: #94a3b8; font-size: 13px; py: 8px;">Active Customers Logged</td>
          <td style="color: #ffffff; font-size: 14px; font-weight: bold; text-align: right;">${escapeHtml(stats.growth?.customers ?? 55)}</td>
        </tr>
        <tr>
          <td style="color: #94a3b8; font-size: 13px; py: 8px;">Verified Supplier Ledgers</td>
          <td style="color: #ffffff; font-size: 14px; font-weight: bold; text-align: right;">${escapeHtml(stats.growth?.suppliers ?? 3)} Supplier(s)</td>
        </tr>
      </table>
    </div>

    <p class="text">We recommend maintaining regular transaction logs on your digital ledger to build stronger credibility metrics for your next scoring cycle.</p>

    <div class="button-container">
      <a href="https://smme411.biz/ledger" class="btn">Log Daily Transactions</a>
    </div>
    `,
    `Performance audit update for ${escapeHtml(businessName)}`
  ),

  // Weekly Investor Platform Report -- real counts only (GET
  // /api/investor/platform-stats), no invented growth percentages or
  // illustrative figures. See backend/lib/investor-weekly-report.js.
  investorWeeklyReport: (investorName, stats) => baseLayout(
    'Your Weekly SMME411 Platform Report',
    `
    <h2 class="title">Weekly Platform Report</h2>
    <p class="text">Hi ${escapeHtml(investorName || 'there')}, here is this week's real platform snapshot (week ending ${escapeHtml(stats.weekEnding)}).</p>

    <div class="highlight-box" style="text-align: left; padding: 30px;">
      <h3 style="margin-top: 0; color: #38bdf8; font-size: 15px; font-weight: bold; border-bottom: 1px solid #1e294b; padding-bottom: 10px;">📈 PLATFORM GROWTH</h3>
      <table style="width: 100%; border-collapse: collapse;">
        <tr>
          <td style="color: #94a3b8; font-size: 13px; py: 8px;">Total Registered Businesses</td>
          <td style="color: #ffffff; font-size: 14px; font-weight: bold; text-align: right;">${escapeHtml(stats.totalBusinesses)}</td>
        </tr>
        <tr>
          <td style="color: #94a3b8; font-size: 13px; py: 8px;">New This Week</td>
          <td style="color: #34d399; font-size: 14px; font-weight: bold; text-align: right;">+${escapeHtml(stats.newBusinessesThisWeek)}</td>
        </tr>
        <tr>
          <td style="color: #94a3b8; font-size: 13px; py: 8px;">Total Certified Compliance Events</td>
          <td style="color: #ffffff; font-size: 14px; font-weight: bold; text-align: right;">${escapeHtml(stats.totalCertifiedEvents)}</td>
        </tr>
        <tr>
          <td style="color: #94a3b8; font-size: 13px; py: 8px;">Certified Events This Week</td>
          <td style="color: #34d399; font-size: 14px; font-weight: bold; text-align: right;">+${escapeHtml(stats.certifiedEventsThisWeek)}</td>
        </tr>
      </table>
    </div>

    <p class="text" style="font-size: 12px;">These are real, live counts pulled directly from the platform database at send time -- not illustrative or projected figures.</p>
    `,
    `Weekly platform report: +${escapeHtml(stats.newBusinessesThisWeek)} new businesses this week`
  ),

  // Monthly Funder Portfolio Report -- real counts and amounts computed
  // from this funder's own funding_applications rows at send time, same
  // as investorWeeklyReport. See backend/lib/funder-portfolio-report.js.
  funderPortfolioReport: (funderName, stats) => baseLayout(
    'Your Monthly SMME411 Portfolio Report',
    `
    <h2 class="title">Your ${escapeHtml(stats.period)} Portfolio Report</h2>
    <p class="text">Hi ${escapeHtml(funderName || 'there')}, here is your real portfolio snapshot for ${escapeHtml(stats.period)}.</p>

    <div class="highlight-box" style="text-align: left; padding: 30px;">
      <h3 style="margin-top: 0; color: #38bdf8; font-size: 15px; font-weight: bold; border-bottom: 1px solid #1e294b; padding-bottom: 10px;">📋 APPLICATIONS</h3>
      <table style="width: 100%; border-collapse: collapse; margin-bottom: 20px;">
        <tr>
          <td style="color: #94a3b8; font-size: 13px; py: 8px;">New This Period</td>
          <td style="color: #34d399; font-size: 14px; font-weight: bold; text-align: right;">+${escapeHtml(stats.newApplicationsThisPeriod)}</td>
        </tr>
        <tr>
          <td style="color: #94a3b8; font-size: 13px; py: 8px;">Total Applications (all time)</td>
          <td style="color: #ffffff; font-size: 14px; font-weight: bold; text-align: right;">${escapeHtml(stats.totalApplications)}</td>
        </tr>
        <tr>
          <td style="color: #94a3b8; font-size: 13px; py: 8px;">Pending Review</td>
          <td style="color: #fbbf24; font-size: 14px; font-weight: bold; text-align: right;">${escapeHtml(stats.pendingCount)}</td>
        </tr>
        <tr>
          <td style="color: #94a3b8; font-size: 13px; py: 8px;">Approved</td>
          <td style="color: #ffffff; font-size: 14px; font-weight: bold; text-align: right;">${escapeHtml(stats.approvedCount)}</td>
        </tr>
        <tr>
          <td style="color: #94a3b8; font-size: 13px; py: 8px;">Rejected</td>
          <td style="color: #ffffff; font-size: 14px; font-weight: bold; text-align: right;">${escapeHtml(stats.rejectedCount)}</td>
        </tr>
        ${stats.avgDecisionDays != null ? `
        <tr>
          <td style="color: #94a3b8; font-size: 13px; py: 8px;">Avg. Time to Decision</td>
          <td style="color: #ffffff; font-size: 14px; font-weight: bold; text-align: right;">${escapeHtml(stats.avgDecisionDays)} day(s)</td>
        </tr>` : ''}
      </table>

      <h3 style="color: #34d399; font-size: 15px; font-weight: bold; border-bottom: 1px solid #1e294b; padding-bottom: 10px; margin-top: 20px;">💰 PORTFOLIO VALUE</h3>
      <table style="width: 100%; border-collapse: collapse;">
        <tr>
          <td style="color: #94a3b8; font-size: 13px; py: 8px;">Total Disbursed (all time)</td>
          <td style="color: #ffffff; font-size: 14px; font-weight: bold; text-align: right;">R${escapeHtml(Number(stats.totalDisbursed || 0).toLocaleString())}</td>
        </tr>
        <tr>
          <td style="color: #94a3b8; font-size: 13px; py: 8px;">Approved, Not Yet Disbursed</td>
          <td style="color: #ffffff; font-size: 14px; font-weight: bold; text-align: right;">R${escapeHtml(Number((stats.totalApprovedAmount || 0) - (stats.totalDisbursed || 0)).toLocaleString())}</td>
        </tr>
        <tr>
          <td style="color: #94a3b8; font-size: 13px; py: 8px;">Pending Review</td>
          <td style="color: #ffffff; font-size: 14px; font-weight: bold; text-align: right;">R${escapeHtml(Number(stats.totalPendingAmount || 0).toLocaleString())}</td>
        </tr>
      </table>
    </div>

    <p class="text" style="font-size: 12px;">These are real, live figures from your own application pipeline at send time -- not illustrative or projected numbers.</p>
    `,
    `Portfolio report for ${escapeHtml(stats.period)}: ${escapeHtml(stats.newApplicationsThisPeriod)} new application(s)`
  )
};
