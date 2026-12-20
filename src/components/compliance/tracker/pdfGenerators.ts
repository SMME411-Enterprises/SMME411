// src/components/compliance/tracker/pdfGenerators.ts
//
// Extracted from ComplianceTracker.tsx (1965 lines -- flagged in the
// duplication/size audit as too large to navigate or review safely).
// These three jsPDF generators never touched React state directly --
// just businessInfo and a few permit-wizard fields -- so they're pure
// functions here instead of closures inside the component, no behavior
// change. Every disclaimer/wording below is load-bearing (see each
// function's own comment): these intentionally read as honest summaries
// SMME411 generated, never as official government documents.
import { jsPDF } from 'jspdf';
import QRCode from 'qrcode';
import { BusinessInfo } from '../../../types';

// This used to render as an "OFFICIAL MUNICIPAL OPERATING PERMIT &
// BYLAW AUTHORIZATION" titled "REPUBLIC OF SOUTH AFRICA MUNICIPAL
// AUTHORITY", with a fake green "MUNICIPAL COUNCIL OFFICIAL TRADING
// VERIFIED & ISSUED" seal and a "Director: Economic Planning & Bylaw
// Coordination / Department of Informal Trade Protection" signature
// block -- impersonating a real government permit for a checklist that
// is, start to finish, self-reported by the trader with no municipal
// backend integration anywhere in this codebase. It also claimed "a
// perpetual legal right to trade, fully shielded from municipal
// harassment or confiscation," which a real inspector would not
// honour and a trader should never rely on. This is now an honest
// summary of what the trader entered into this checklist, matching the
// disclosure treatment already used for the CIPC summary and B-BBEE
// draft affidavit in this same file.
export async function printMunicipalPermitPdf(
  businessInfo: BusinessInfo,
  opts: { licenceType: string; muniId: 'cpt' | 'jhb' | 'etu' | 'tsh' | 'nmb'; mappedLocation: { lat: number; lng: number; ward: string } | null }
) {
  try {
    const { licenceType, muniId, mappedLocation } = opts;
    const bId = businessInfo.id || 'b-gugulethu-trader';
    const doc = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4'
    });

    doc.setDrawColor(30, 41, 59);
    doc.setLineWidth(0.8);
    doc.rect(8, 8, 194, 281);

    doc.setFillColor(30, 41, 59);
    doc.rect(12, 12, 186, 36, 'F');

    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(17);
    doc.text('SMME411 TRADING READINESS CHECKLIST', 20, 24);
    doc.setFontSize(10.5);
    doc.setFont('helvetica', 'normal');
    doc.text('NOT AN OFFICIAL MUNICIPAL PERMIT', 20, 31);
    doc.text('Self-Reported Checklist Summary', 20, 37);

    doc.setTextColor(15, 23, 42);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.text('TRADER-REPORTED DETAILS', 15, 65);

    doc.setDrawColor(226, 232, 240);
    doc.line(15, 68, 195, 68);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);

    let y = 76;
    const drawField = (label: string, value: string) => {
      doc.setFont('helvetica', 'bold');
      doc.text(label, 15, y);
      doc.setFont('helvetica', 'normal');
      doc.text(value, 65, y);
      y += 8;
    };

    const selectedMuniName = muniId === 'cpt' ? 'City of Cape Town' :
                             muniId === 'jhb' ? 'City of Johannesburg' :
                             muniId === 'etu' ? 'eThekwini Metropolitan' :
                             muniId === 'tsh' ? 'City of Tshwane' : 'Nelson Mandela Bay';

    drawField('Enterprise / Trading Name:', businessInfo.name);
    drawField('Reported Operator:', businessInfo.owner || 'Registered Trader');
    drawField('Municipal Region (self-selected):', selectedMuniName);
    drawField('Trading Category (self-selected):', licenceType.toUpperCase());
    drawField('SMME411 Reference:', `CHECKLIST-${bId.toUpperCase().slice(-6)}-${muniId.toUpperCase()}`);
    drawField('Device GPS at Checklist Time:', mappedLocation ? `LAT ${mappedLocation.lat.toFixed(4)}, LNG ${mappedLocation.lng.toFixed(4)}` : 'Not captured');
    drawField('Ward (self-reported):', mappedLocation ? mappedLocation.ward : 'Not set');
    drawField('Checklist Generated:', new Date().toLocaleDateString('en-ZA'));

    try {
      const verifyUrl = `${window.location.origin}/business/${bId}`;
      const qrUrl = await QRCode.toDataURL(verifyUrl, { width: 100, margin: 1 });
      doc.addImage(qrUrl, 'PNG', 150, 72, 35, 35);
      doc.setFontSize(8);
      doc.setTextColor(100, 116, 139);
      doc.text('Scan to View Business Profile', 148, 111);
    } catch (e) {
      console.error('QR Code generation error:', e);
    }

    y = 135;
    doc.setTextColor(15, 23, 42);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13);
    doc.text('DISCLAIMER', 15, y);
    doc.line(15, y + 3, 195, y + 3);
    y += 11;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(71, 85, 105);

    const p1 = "This document summarises a self-reported readiness checklist completed by the trader named above on SMME411. It is not an official municipal trading permit, has not been issued by any municipality, and was not inspected by any municipal official or accredited agent.";
    const splitP1 = doc.splitTextToSize(p1, 180);
    doc.text(splitP1, 15, y);
    y += 24;

    const p2 = "This checklist does not grant a legal right to trade and provides no protection from municipal enforcement, zoning fines, or confiscation. To trade legally, apply for an informal trading permit directly with your local municipality.";
    const splitP2 = doc.splitTextToSize(p2, 180);
    doc.text(splitP2, 15, y);
    y += 24;

    doc.setTextColor(148, 163, 184);
    doc.setFontSize(7.5);
    doc.text(`SMME411 Reference: CHECKLIST-${bId.toUpperCase().slice(-8)}`, 15, 274);
    doc.text('Generated by SMME411. Not affiliated with, issued by, or verified against any South African municipality.', 15, 279);

    doc.save(`SMME411-Trading-Checklist-${businessInfo.name.replace(/\s+/g, '_')}.pdf`);
  } catch (err) {
    console.error('Failed to generate Trading Readiness Checklist PDF:', err);
  }
}

export async function printCor143Pdf(businessInfo: BusinessInfo) {
  try {
    const bId = businessInfo.id || 'b-gugulethu-trader';
    const doc = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4'
    });

    // Borders
    doc.setDrawColor(30, 41, 59);
    doc.setLineWidth(0.8);
    doc.rect(8, 8, 194, 281);

    // Header block
    doc.setFillColor(30, 41, 59);
    doc.rect(12, 12, 186, 36, 'F');

    // Title Text -- this is a summary generated by SMME411 from
    // self-reported / format-verified data, not an official CIPC
    // document. It used to be titled and branded as if issued by the
    // Companies and Intellectual Property Commission itself, with a fake
    // "CIPC OFFICIAL SEAL" and a "Registrar of Companies" signature block
    // -- effectively impersonating a real government certificate for a
    // registration that was, at best, only format-validated locally.
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(18);
    doc.text('SMME411 COMPLIANCE SUMMARY', 20, 24);
    doc.setFontSize(11);
    doc.setFont('helvetica', 'normal');
    doc.text('NOT AN OFFICIAL CIPC DOCUMENT', 20, 31);
    doc.text('Self-Reported Registration Details', 20, 37);

    // Main certificate content
    doc.setTextColor(15, 23, 42);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13);
    doc.text('ENTERPRISE INFORMATION', 15, 65);

    doc.setDrawColor(226, 232, 240);
    doc.line(15, 68, 195, 68);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);

    let y = 76;
    const drawField = (label: string, value: string) => {
      doc.setFont('helvetica', 'bold');
      doc.text(label, 15, y);
      doc.setFont('helvetica', 'normal');
      doc.text(value, 65, y);
      y += 8;
    };

    drawField('Enterprise Name:', `${businessInfo.name} (Pty) Ltd`);
    drawField('Registration Number:', businessInfo.cipcNumber || 'Not on file');
    drawField('Enterprise Type:', 'Private Company (Pty) Ltd');
    drawField('Summary Generated:', new Date().toLocaleDateString('en-ZA'));
    drawField('Country of Origin:', 'Republic of South Africa');
    drawField('Director & Shareholder:', businessInfo.owner || 'Registered Trader');
    drawField('SARS Tax Status:', businessInfo.sarsNumber ? `On file (${businessInfo.sarsNumber})` : 'Not on file');

    // Dynamic QR Code block
    try {
      const verifyUrl = `${window.location.origin}/business/${bId}`;
      const qrUrl = await QRCode.toDataURL(verifyUrl, { width: 100, margin: 1 });
      doc.addImage(qrUrl, 'PNG', 150, 72, 35, 35);
      doc.setFontSize(8);
      doc.setTextColor(100, 116, 139);
      doc.text('Scan to Verify Status', 150, 111);
    } catch (e) {
      console.error('QR Code generation error:', e);
    }

    // Disclaimer -- this used to read as an "OFFICIAL DECLARATION OF
    // INCORPORATION" falsely claiming Home Affairs pre-verification and
    // real-time CIPC synchronisation, backed by a fake vector "CIPC
    // OFFICIAL SEAL" and "Registrar of Companies" signature line. None of
    // that is true: at most, the registration number above passed local
    // format validation (see ComplianceTracker's CIPC form). This is a
    // summary of what's on file with SMME411, not a substitute for
    // checking the enterprise's actual status at bizportal.gov.za.
    y = 135;
    doc.setTextColor(15, 23, 42);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13);
    doc.text('DISCLAIMER', 15, y);
    doc.line(15, y + 3, 195, y + 3);
    y += 11;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(71, 85, 105);

    const p1 = "This is a summary of the registration details this enterprise has recorded on SMME411, generated by SMME411 -- it is not an official CIPC certificate and was not issued by the Companies and Intellectual Property Commission.";
    const splitP1 = doc.splitTextToSize(p1, 180);
    doc.text(splitP1, 15, y);
    y += 24;

    const p2 = "The registration number above has only been checked for correct format on this deployment; it has not been cross-checked against the live CIPC registry. Verify the enterprise's actual registration status directly at bizportal.gov.za.";
    const splitP2 = doc.splitTextToSize(p2, 180);
    doc.text(splitP2, 15, y);
    y += 24;

    // Footer
    doc.setTextColor(148, 163, 184);
    doc.setFontSize(7.5);
    doc.text(`SMME411 Reference: SUMMARY-${bId.toUpperCase().slice(-8)}`, 15, 274);
    doc.text('Generated by SMME411. Not affiliated with or issued by the CIPC.', 15, 279);

    doc.save(`SMME411-Compliance-Summary-${businessInfo.name.replace(/\s+/g, '_')}.pdf`);
  } catch (err) {
    console.error('Failed to generate COR14.3 PDF:', err);
  }
}

export async function printAffidavitPdf(businessInfo: BusinessInfo) {
  try {
    const bId = businessInfo.id || 'b-gugulethu-trader';
    const doc = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4'
    });

    // Borders
    doc.setDrawColor(15, 23, 42);
    doc.setLineWidth(0.8);
    doc.rect(8, 8, 194, 281);

    // Header block
    doc.setFillColor(15, 23, 42);
    doc.rect(12, 12, 186, 32, 'F');

    // Title Text -- this used to hardcode "4. The enterprise qualifies as
    // a Level 1 B-BBEE contributor on the basis of 100% Black Ownership"
    // as a pre-filled sworn declaration for every business regardless of
    // its actual ownership, and claimed the owner's ID number was
    // "Pre-verified with DHA via SMME411" (never true -- SMME411 has no
    // DHA integration). Presenting this as an already-true "SWORN
    // AFFIDAVIT" ready to print and sign risked the owner submitting a
    // false B-BBEE ownership declaration without ever having stated it
    // themselves. This is now an explicit unofficial DRAFT with the
    // ownership/identity fields left for the owner to fill in themselves
    // before it means anything.
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(16);
    doc.text('DRAFT AFFIDAVIT - B-BBEE EXEMPTED MICRO ENTERPRISE', 20, 24);
    doc.setFontSize(9.5);
    doc.setFont('helvetica', 'normal');
    doc.text('UNOFFICIAL DRAFT -- REVIEW EVERY DECLARATION BEFORE SIGNING', 20, 31);
    doc.text('Not valid until signed before a Commissioner of Oaths', 20, 37);

    doc.setTextColor(15, 23, 42);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);

    let y = 58;
    doc.text('I, the undersigned,', 15, y);
    y += 8;

    const drawField = (label: string, value: string) => {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9.5);
      doc.text(label, 15, y);
      doc.setFont('helvetica', 'normal');
      doc.text(value, 65, y);
      y += 7;
    };

    drawField('Full Name & Surname:', businessInfo.owner || 'Registered Trader');
    drawField('Identity Number:', '_________________________ (complete before signing)');
    drawField('Physical Address:', businessInfo.location || '_________________________');

    y += 3;
    doc.setFont('helvetica', 'bold');
    doc.text('Would declare under oath as follows (review and edit before signing):', 15, y);
    y += 8;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(51, 65, 85);

    const items = [
      `1. The contents of this statement are to the best of my knowledge a true and accurate reflection of the facts.`,
      `2. I am a member / director / owner of the following enterprise and am duly authorized to act on its behalf:`,
      `   • Enterprise Name: ${businessInfo.name} (Pty) Ltd`,
      `   • Registration Number: ${businessInfo.cipcNumber || 'Not on file'}`,
      `   • Physical Address: ${businessInfo.location}`,
      `3. The annual total revenue of the enterprise was less than or equal to R10,000,000.00 (Ten Million Rands). [Confirm against your own records -- this is not independently audited by SMME411.]`,
      `4. The enterprise's B-BBEE ownership level is: _________________________ [State actual ownership -- do not sign unless this reflects reality].`,
      `5. I understand that false declarations constitute a criminal offense punishable in terms of Section 9 of the Justices of the Peace and Commissioners of Oaths Act.`
    ];

    items.forEach(item => {
      const lines = doc.splitTextToSize(item, 178);
      doc.text(lines, 15, y);
      y += (lines.length * 4.5) + 2.5;
    });

    y += 2;
    doc.setDrawColor(203, 213, 225);
    doc.line(15, y, 195, y);
    y += 8;

    // Signatures
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(15, 23, 42);
    doc.text('DEPONENT SIGNATURE', 15, y);
    doc.text('COMMISSIONER OF OATHS STAMP', 110, y);
    y += 18;

    doc.setLineWidth(0.3);
    doc.line(15, y, 85, y);
    doc.line(110, y, 185, y);
    y += 5;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.text('Deponent (Digital Verification Stamp)', 15, y);
    doc.text('Commissioner of Oaths Signature & Seal', 110, y);

    y += 4;
    doc.setTextColor(100, 116, 139);
    doc.text(`Signed at: ${businessInfo.location.split(',')[0] || 'Cape Town'}`, 15, y);
    doc.text(`Designation: Practitioner / Ward Officer`, 110, y);

    y += 4;
    doc.text(`Date of Signature: ${new Date().toLocaleDateString('en-ZA')}`, 15, y);
    doc.text(`Official Stamp Date: ${new Date().toLocaleDateString('en-ZA')}`, 110, y);

    // Footer
    doc.setTextColor(148, 163, 184);
    doc.setFontSize(7.5);
    doc.text(`SMME411 Reference: DRAFT-${bId.toUpperCase().slice(-8)}`, 15, 274);
    doc.text('Unofficial draft generated by SMME411. Has no legal effect until reviewed, corrected, and signed before a Commissioner of Oaths.', 15, 279);

    doc.save(`B-BBEE-Affidavit-DRAFT-${businessInfo.name.replace(/\s+/g, '_')}.pdf`);
  } catch (err) {
    console.error('Failed to generate Affidavit PDF:', err);
  }
}
