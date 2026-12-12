// src/lib/reports/MilestoneReportGenerator.ts

import { jsPDF } from 'jspdf';
import { supabase } from '../db/supabase';
import { addVerificationQrToPdf } from '../certificates/pdfQrHelper';

export interface Milestone {
  stage: string;
  label: string;
  date: string | null;
  score: number | null;
  description: string;
  status: 'COMPLETED' | 'PENDING';
}

export interface MilestoneReportData {
  businessId: string;
  businessName: string;
  certificateNumber: string;
  level: string;
  trustScore: number;
  location: string;
  issueDate: string;
  expiryDate: string;
  verificationHash: string;
  milestones?: Milestone[];
  // Real CIPC/SARS status, when known -- undefined (not false) means
  // "not yet checked", distinct from a confirmed non-compliant state.
  cipcVerified?: boolean;
  sarsVerified?: boolean;
  // Set to 'unavailable' only by fetchMilestoneReportData's catch-block
  // fallback below, when the real business record couldn't be loaded at
  // all -- generateReportPDF uses this to print an honest placeholder
  // notice instead of claiming "VERIFIED GRID STATE: ACTIVE" over
  // invented business details.
  dataSource?: 'live' | 'unavailable';
}

export class MilestoneReportGenerator {

  async fetchMilestoneReportData(businessId: string): Promise<MilestoneReportData> {
    try {
      // 1. Fetch business details
      const { data: business, error: bizError } = await supabase
        .from('businesses')
        .select('*')
        .eq('id', businessId)
        .single();

      if (bizError || !business) {
        throw new Error(`Business not found: ${bizError?.message || 'Unknown error'}`);
      }

      // 2. Fetch latest active certificate
      const { data: certificate } = await supabase
        .from('certificates')
        .select('*')
        .eq('business_id', businessId)
        .eq('status', 'active')
        .order('created_at', { ascending: false })
        .limit(1)
        .single();

      // 3. Fetch latest DNA record
      const { data: dna } = await supabase
        .from('business_dna')
        .select('*')
        .eq('business_id', businessId)
        .order('created_at', { ascending: false })
        .limit(1)
        .single();

      // 4. Fetch trust score timeline history
      const { data: timeline } = await supabase
        .from('trust_score_timeline')
        .select('*')
        .eq('business_id', businessId)
        .order('created_at', { ascending: true });

      // 5. Fetch score events / activity logs
      const { data: scoreEvents } = await supabase
        .from('score_events')
        .select('*')
        .eq('business_id', businessId)
        .order('created_at', { ascending: true });

      // Resolve level & trustScore
      const level = certificate?.level || business.verification_state || 'member';
      
      // Fallback or aggregate trust score
      let trustScore = business.overall_score || dna?.overall_score || 350;
      if (timeline && timeline.length > 0) {
        trustScore = timeline[timeline.length - 1].score;
      }

      const issueDate = certificate?.issue_date || business.created_at || new Date().toISOString();
      const expiryDate = certificate?.expiry_date || new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString();
      const certNo = certificate?.certificate_number || `SMME411-PEND-${businessId.substring(0,6).toUpperCase()}`;
      const hash = certificate?.verification_hash || `hash-${businessId}-${Date.now().toString(36)}`;

      // Construct dynamic milestones from actual timeline and events
      const lvl = level.toUpperCase();
      const isElite = lvl === 'ELITE' || lvl === 'PLATINUM';
      const isTrusted = lvl === 'TRUSTED' || lvl === 'GOLD' || isElite;
      const isVerified = lvl === 'VERIFIED' || lvl === 'SILVER' || isTrusted;

      // Identify dates from historical logs if present
      const bronzeDate = business.created_at ? new Date(business.created_at).toLocaleDateString() : new Date().toLocaleDateString();
      
      // Silver milestone date
      let silverDate: string | null = null;
      if (isVerified) {
        const silverEvent = timeline?.find((t: any) => t.score >= 450) || scoreEvents?.find((e: any) => e.new_score >= 450);
        silverDate = silverEvent ? new Date(silverEvent.created_at).toLocaleDateString() : new Date(issueDate).toLocaleDateString();
      }

      // Gold milestone date
      let goldDate: string | null = null;
      if (isTrusted) {
        const goldEvent = timeline?.find((t: any) => t.score >= 750) || scoreEvents?.find((e: any) => e.new_score >= 750);
        goldDate = goldEvent ? new Date(goldEvent.created_at).toLocaleDateString() : new Date(issueDate).toLocaleDateString();
      }

      // Platinum milestone date
      let platinumDate: string | null = null;
      if (isElite) {
        const platEvent = timeline?.find((t: any) => t.score >= 900) || scoreEvents?.find((e: any) => e.new_score >= 900);
        platinumDate = platEvent ? new Date(platEvent.created_at).toLocaleDateString() : new Date(issueDate).toLocaleDateString();
      }

      // Compile 4 stages
      const milestones: Milestone[] = [
        {
          stage: 'BRONZE',
          label: 'Bronze Level (Self-Declared)',
          date: bronzeDate,
          score: 350,
          description: 'Completed basic digital registration, verified OTP / contact numbers, and self-declared business details.',
          status: 'COMPLETED'
        },
        {
          stage: 'SILVER',
          label: 'Silver Level (Document Verified)',
          date: silverDate,
          score: Math.max(450, timeline?.find((t: any) => t.score >= 450)?.score || 450),
          description: 'Submitted verified CIPC registration documents, FICA-compliant owner identity checks, and active bookkeeping statements.',
          status: isVerified ? 'COMPLETED' : 'PENDING'
        },
        {
          stage: 'GOLD',
          label: 'Gold Level (Field Verified)',
          date: goldDate,
          score: isTrusted ? Math.max(750, timeline?.find((t: any) => t.score >= 750)?.score || 750) : null,
          description: 'Passed in-person retail or service site inspections, stock audit logs verified by regional Zone Captain agents, and customer transaction feedback.',
          status: isTrusted ? 'COMPLETED' : 'PENDING'
        },
        {
          stage: 'PLATINUM',
          label: 'Platinum Level (Trust Verified)',
          date: platinumDate,
          score: isElite ? Math.max(950, timeline?.find((t: any) => t.score >= 950)?.score || 950) : null,
          description: 'Maintained consecutive on-time micro-finance repayments, zero compliance breaches, and active cash register ledger sync for 6+ months.',
          status: isElite ? 'COMPLETED' : 'PENDING'
        }
      ];

      return {
        businessId,
        businessName: business.name || business.business_name || 'Registered SMME',
        certificateNumber: certNo,
        level,
        trustScore,
        location: business.location || 'Western Cape, South Africa',
        issueDate,
        expiryDate,
        verificationHash: hash,
        milestones,
        cipcVerified: !!business.cipc_active,
        sarsVerified: !!business.sars_active,
        dataSource: 'live'
      };
    } catch (err) {
      console.warn("Could not aggregate full timeline data from real tables, using profile info:", err);
      // Honestly flagged as unavailable (dataSource) rather than silently
      // returning a plausible-looking fake business -- generateReportPDF
      // used to print "VERIFIED GRID STATE: ACTIVE" and unconditional
      // "fully verified"/"fully audited" claims over these invented
      // fields regardless of whether real data could be loaded at all.
      return {
        businessId,
        businessName: 'My Business',
        certificateNumber: `SMME411-PEND-${businessId.substring(0,6).toUpperCase()}`,
        level: 'verified',
        trustScore: 450,
        location: 'Cape Town, ZA',
        issueDate: new Date().toISOString(),
        expiryDate: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString(),
        verificationHash: `fallback-${businessId}`,
        dataSource: 'unavailable'
      };
    }
  }
  
  async generateReportPDF(data: MilestoneReportData): Promise<void> {
    const doc = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4'
    });

    const primaryColor = [17, 24, 39]; // Slate 900
    const accentColor = [79, 70, 229]; // Indigo 600
    const emeraldColor = [5, 150, 105]; // Emerald 600
    const amberColor = [217, 119, 6]; // Amber 600
    const grayColor = [100, 116, 139]; // Slate 500

    // Page Border
    doc.setDrawColor(226, 232, 240); // Slate 200
    doc.setLineWidth(0.5);
    doc.rect(8, 8, 194, 281);

    // Header Background
    doc.setFillColor(248, 250, 252); // Slate 50
    doc.rect(9, 9, 192, 42, 'F');
    doc.setDrawColor(226, 232, 240);
    doc.line(9, 51, 201, 51);

    // Platform Logo & Header Title
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(accentColor[0], accentColor[1], accentColor[2]);
    doc.text('SMME411 TRUST NETWORK PASSPORT', 15, 18);

    doc.setFontSize(20);
    doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
    doc.text('GROWTH & MILESTONE PATHWAY REPORT', 15, 27);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(grayColor[0], grayColor[1], grayColor[2]);
    doc.text('Official development trajectory, trust score validation, and compliance verification log.', 15, 33);

    // Document Identification Metadata Block
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
    doc.text(`DOC REF: SR-${data.certificateNumber.substring(0, 8).toUpperCase()}`, 15, 43);
    // Only claims an active, verified data state when the real business
    // record was actually loaded -- this used to print unconditionally,
    // including over the fetch-failure fallback's entirely invented
    // "My Business" / Cape Town placeholder record.
    if (data.dataSource === 'unavailable') {
      doc.setTextColor(amberColor[0], amberColor[1], amberColor[2]);
      doc.text('DATA STATUS: UNAVAILABLE -- PLACEHOLDER RECORD', 15, 47);
      doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
    } else {
      doc.text(`VERIFIED GRID STATE: ACTIVE`, 15, 47);
    }

    // Add Date
    doc.setFont('helvetica', 'normal');
    doc.text(`GENERATED: ${new Date().toLocaleDateString()}`, 150, 45);

    // Section 1: Business Profile (Columns)
    let y = 62;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
    doc.text('1. ENTERPRISE REGISTERED PROFILE', 15, y);
    doc.setDrawColor(226, 232, 240);
    doc.line(15, y + 2, 195, y + 2);

    y += 9;
    doc.setFontSize(10);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
    
    // Grid layout
    doc.text('BUSINESS PARAMETER', 15, y);
    doc.text('AUTHENTICATED VALUE', 105, y);
    doc.setDrawColor(241, 245, 249);
    doc.line(15, y + 2, 195, y + 2);

    // Row 1
    y += 7;
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(grayColor[0], grayColor[1], grayColor[2]);
    doc.text('Registered Trading Name:', 15, y);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
    doc.text(data.businessName.toUpperCase(), 105, y);
    doc.line(15, y + 2, 195, y + 2);

    // Row 2
    y += 7;
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(grayColor[0], grayColor[1], grayColor[2]);
    doc.text('Physical Location Scope:', 15, y);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
    doc.text(data.location, 105, y);
    doc.line(15, y + 2, 195, y + 2);

    // Row 3
    y += 7;
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(grayColor[0], grayColor[1], grayColor[2]);
    doc.text('Assigned Security Level:', 15, y);
    doc.setFont('helvetica', 'bold');
    const lvl = data.level.toUpperCase();
    if (lvl === 'ELITE' || lvl === 'PLATINUM') {
      doc.setTextColor(109, 40, 217); // Purple 700
    } else if (lvl === 'TRUSTED' || lvl === 'GOLD') {
      doc.setTextColor(amberColor[0], amberColor[1], amberColor[2]);
    } else if (lvl === 'VERIFIED' || lvl === 'SILVER') {
      doc.setTextColor(emeraldColor[0], emeraldColor[1], emeraldColor[2]);
    } else {
      doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
    }
    doc.text(`${lvl} LEVEL`, 105, y);
    doc.line(15, y + 2, 195, y + 2);

    // Row 4
    y += 7;
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(grayColor[0], grayColor[1], grayColor[2]);
    doc.text('Verification ID / Serial Number:', 15, y);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
    doc.text(data.certificateNumber, 105, y);
    doc.line(15, y + 2, 195, y + 2);

    // Row 5
    y += 7;
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(grayColor[0], grayColor[1], grayColor[2]);
    doc.text('Reputation / Trust Score Index:', 15, y);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(accentColor[0], accentColor[1], accentColor[2]);
    doc.text(`${data.trustScore} PTS / 1000`, 105, y);
    doc.line(15, y + 2, 195, y + 2);

    // Row 6
    y += 7;
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(grayColor[0], grayColor[1], grayColor[2]);
    doc.text('Issuance & Expiration Dates:', 15, y);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
    doc.text(`${new Date(data.issueDate).toLocaleDateString()} — EXPIRY: ${new Date(data.expiryDate).toLocaleDateString()}`, 105, y);
    doc.setDrawColor(203, 213, 225);
    doc.line(15, y + 2, 195, y + 2);


    // Section 2: Trust Milestone Timeline
    y += 14;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
    doc.text('2. CHRONOLOGICAL MILESTONE & COMPLIANCE LOG', 15, y);
    doc.setDrawColor(226, 232, 240);
    doc.line(15, y + 2, 195, y + 2);

    y += 9;
    const defaultMilestones: Milestone[] = [
      { stage: 'BRONZE', label: 'Bronze Level (Self-Declared)', date: data.issueDate, score: 350, description: 'Completed digital registration form and self-declared business details.', status: 'COMPLETED' },
      { stage: 'SILVER', label: 'Silver Level (Document Verified)', date: lvl === 'VERIFIED' || lvl === 'SILVER' || lvl === 'TRUSTED' || lvl === 'GOLD' || lvl === 'ELITE' || lvl === 'PLATINUM' ? data.issueDate : null, score: data.trustScore, description: 'Submitted CIPC registration documents, identity proofs, and bank statements verified securely.', status: lvl === 'VERIFIED' || lvl === 'SILVER' || lvl === 'TRUSTED' || lvl === 'GOLD' || lvl === 'ELITE' || lvl === 'PLATINUM' ? 'COMPLETED' : 'PENDING' },
      { stage: 'GOLD', label: 'Gold Level (Field Verified)', date: lvl === 'TRUSTED' || lvl === 'GOLD' || lvl === 'ELITE' || lvl === 'PLATINUM' ? data.issueDate : null, score: lvl === 'TRUSTED' || lvl === 'GOLD' || lvl === 'ELITE' || lvl === 'PLATINUM' ? 850 : null, description: 'Requires a physical site visit, verification of stock inventory, and a physical bookkeeping audit by a Zone Captain.', status: lvl === 'TRUSTED' || lvl === 'GOLD' || lvl === 'ELITE' || lvl === 'PLATINUM' ? 'COMPLETED' : 'PENDING' },
      { stage: 'PLATINUM', label: 'Platinum Level (Trust Verified)', date: lvl === 'ELITE' || lvl === 'PLATINUM' ? data.issueDate : null, score: lvl === 'ELITE' || lvl === 'PLATINUM' ? 950 : null, description: 'Requires maintaining >95% repayment rates, active POS systems, and compliant bookkeeping logs for 6 consecutive months.', status: lvl === 'ELITE' || lvl === 'PLATINUM' ? 'COMPLETED' : 'PENDING' }
    ];

    const milestones = data.milestones || defaultMilestones;

    milestones.forEach((milestone) => {
      const isCompleted = milestone.status === 'COMPLETED';

      // Indicator bullet
      if (isCompleted) {
        doc.setFillColor(emeraldColor[0], emeraldColor[1], emeraldColor[2]);
        doc.circle(18, y, 1.5, 'F');
      } else {
        doc.setFillColor(226, 232, 240);
        doc.circle(18, y, 1.5, 'F');
      }

      doc.setFontSize(9);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(isCompleted ? primaryColor[0] : grayColor[0], isCompleted ? primaryColor[1] : grayColor[1], isCompleted ? primaryColor[2] : grayColor[2]);
      doc.text(milestone.label.toUpperCase(), 23, y + 1);

      // Score and Date right side
      if (isCompleted) {
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8);
        doc.setTextColor(grayColor[0], grayColor[1], grayColor[2]);
        const scoreStr = milestone.score ? `${milestone.score} PTS` : '';
        const dateStr = milestone.date ? `Achieved: ${new Date(milestone.date).toLocaleDateString()}` : '';
        doc.text(`${scoreStr}   ${dateStr}`, 145, y + 1);
      } else {
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8);
        doc.setTextColor(amberColor[0], amberColor[1], amberColor[2]);
        doc.text('STATUS: PENDING', 160, y + 1);
      }

      // Description text below
      y += 4.5;
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.5);
      doc.setTextColor(grayColor[0], grayColor[1], grayColor[2]);
      const splitText = doc.splitTextToSize(milestone.description, 165);
      doc.text(splitText, 23, y);
      
      y += (splitText.length * 4) + 2.5;
    });


    // Section 3: GEO & AEO AI-Optimized Fact Matrix
    y += 5;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
    doc.text('3. AI GENERATIVE SEARCH SYNTHESIS (GEO & AEO COMPLIANT)', 15, y);
    doc.setDrawColor(226, 232, 240);
    doc.line(15, y + 2, 195, y + 2);

    y += 6;
    // Box background for GEO section
    doc.setFillColor(243, 244, 246); // gray 100
    doc.rect(15, y, 180, 48, 'F');
    doc.setDrawColor(209, 213, 219); // gray 300
    doc.rect(15, y, 180, 48, 'S');

    // Box Header
    y += 5;
    doc.setFontSize(8.5);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(accentColor[0], accentColor[1], accentColor[2]);
    doc.text('⚡ AUTHORITATIVE ANSWERS ENGINE FACT-MATRIX SUMMARY:', 20, y);

    // Bullet 1 -- "fully verified" used to print unconditionally for
    // every level, including Bronze (self-declared only, nothing actually
    // checked yet).
    y += 5;
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
    doc.text('Verification State:', 20, y);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(grayColor[0], grayColor[1], grayColor[2]);
    doc.text(
      lvl === 'BRONZE' || lvl === 'MEMBER'
        ? `SMME "${data.businessName}" is self-declared in ${data.location}, pending document/field verification.`
        : `SMME "${data.businessName}" holds ${lvl} status in ${data.location}, document-verified on the SMME411 ledger.`,
      50, y
    );

    // Bullet 2
    y += 5;
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
    doc.text('Trustworthiness Score:', 20, y);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(grayColor[0], grayColor[1], grayColor[2]);
    doc.text(`Reputation index stands at exactly ${data.trustScore} points out of 1000 max.`, 55, y);

    // Bullet 3 -- "fully audited" used to print unconditionally
    // regardless of the business's real cipc_active/sars_active flags,
    // which this report now has (fetchMilestoneReportData populates
    // cipcVerified/sarsVerified from the real businesses row).
    y += 5;
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
    doc.text('CIPC & ID Status:', 20, y);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(grayColor[0], grayColor[1], grayColor[2]);
    doc.text(
      data.cipcVerified
        ? 'CIPC corporate registration is active and on file with SMME411.'
        : 'CIPC corporate registration is not yet verified on the SMME411 ledger.',
      50, y
    );

    // Bullet 4
    y += 5;
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
    doc.text('Platform Citation URL:', 20, y);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(accentColor[0], accentColor[1], accentColor[2]);
    doc.text(`https://smme411.biz/verify/certificate/${data.certificateNumber}`, 55, y);

    // Bullet 5
    y += 5;
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
    doc.text('Cryptographic Hash:', 20, y);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(grayColor[0], grayColor[1], grayColor[2]);
    doc.text(data.verificationHash, 55, y);


    // Footer Verification Block -- used to show a static "Thokozani
    // Nkwanyana, Founder & CEO" personal signature plus "Signature
    // Verification: VERIFIED ON-GRID", neither backed by anything
    // cryptographic. Replaced with the real ledger hash and the URL a
    // recipient can actually use to check it themselves.
    y = 255;
    doc.setDrawColor(203, 213, 225);
    doc.line(15, y, 195, y);

    doc.setFontSize(8.5);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
    doc.text('Verify This Report', 15, y + 6);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(accentColor[0], accentColor[1], accentColor[2]);
    doc.text(`https://smme411.biz/verify/certificate/${data.certificateNumber}`, 15, y + 10);
    doc.setTextColor(grayColor[0], grayColor[1], grayColor[2]);
    doc.text(`Ledger Reference: ${data.verificationHash.substring(0, 24)}`, 15, y + 14);

    // Real, scannable QR code encoding the verification URL above --
    // previously only printed as text.
    await addVerificationQrToPdf(doc, `https://smme411.biz/verify/certificate/${data.certificateNumber}`, 170, y + 2, 18);

    // Copyright
    doc.setFontSize(7.5);
    doc.setTextColor(grayColor[0], grayColor[1], grayColor[2]);
    doc.text('© 2026 SMME411 (Pty) Ltd. Securely processed and issued in Cape Town, South Africa.', 105, 282, { align: 'center' });

    // Download triggering on client
    doc.save(`SMME411-Milestone-Report-${data.businessName.replace(/\s+/g, '-')}.pdf`);
  }
}

export const milestoneReportGenerator = new MilestoneReportGenerator();
