// src/lib/partners/ad-analytics-db.ts

import { jsPDF } from 'jspdf';

export interface AdAnalyticsRecord {
  adId: string;
  businessName: string;
  url: string;
  views: number;
  clicks: number;
  lastViewedAt: string;
  lastClickedAt: string;
  ctr: number; // Click-Through Rate percentage
  dailyStats: Array<{ date: string; views: number; clicks: number }>;
  recentVisits: Array<{ id: string; timestamp: string; referrer: string; device: string; location: string }>;
}

const STORAGE_KEY = 'smme411_ad_analytics_v1';

// Real, in-browser signal for the device that made a click -- read from the
// clicking browser's own navigator.userAgent at the moment of the click,
// not fabricated. There is no equivalent real signal for location in this
// click-recording path: this is a client-only localStorage store with no
// server request to inspect headers/IP against, and no Geolocation API
// consent is requested here, so location is labeled honestly as not
// tracked instead (see recordClick below).
function detectDeviceFromUserAgent(ua: string): string {
  const isTablet = /iPad|Tablet/i.test(ua);
  const isMobile = !isTablet && /Mobi|Android|iPhone/i.test(ua);
  const formFactor = isTablet ? 'Tablet' : isMobile ? 'Mobile' : 'Desktop';

  const platform = /Android/i.test(ua)
    ? 'Android'
    : /iPhone|iPad|iPod/i.test(ua)
    ? 'iOS'
    : /Windows/i.test(ua)
    ? 'Windows'
    : /Macintosh|Mac OS/i.test(ua)
    ? 'Mac'
    : /Linux/i.test(ua)
    ? 'Linux'
    : null;

  if (platform) return `${formFactor} ${platform}`;

  const browser = /Edg\//i.test(ua)
    ? 'Edge'
    : /Chrome\//i.test(ua)
    ? 'Chrome'
    : /Firefox\//i.test(ua)
    ? 'Firefox'
    : /Safari\//i.test(ua)
    ? 'Safari'
    : 'Browser';

  return `${formFactor} ${browser}`;
}

class AdAnalyticsDB {
  private records: Map<string, AdAnalyticsRecord> = new Map();

  constructor() {
    this.loadFromStorage();
  }

  private loadFromStorage() {
    if (typeof window === 'undefined') return;
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed: Record<string, AdAnalyticsRecord> = JSON.parse(raw);
        Object.entries(parsed).forEach(([id, rec]) => {
          this.records.set(id, rec);
        });
      } else {
        this.seedInitialData();
      }
    } catch (e) {
      console.warn('Failed to load ad analytics from localStorage:', e);
      this.seedInitialData();
    }
  }

  private seedInitialData() {
    const today = new Date().toISOString().split('T')[0];
    const yesterday = new Date(Date.now() - 86400000).toISOString().split('T')[0];
    const prevDay = new Date(Date.now() - 86400000 * 2).toISOString().split('T')[0];

    const defaultRecords: AdAnalyticsRecord[] = [
      {
        adId: 'sp-demo',
        businessName: 'Kasi Bulk Traders Wholesale',
        url: 'https://kasibulktraders.co.za',
        views: 1240,
        clicks: 86,
        lastViewedAt: new Date().toISOString(),
        lastClickedAt: new Date().toISOString(),
        ctr: 6.94,
        dailyStats: [
          { date: prevDay, views: 380, clicks: 24 },
          { date: yesterday, views: 420, clicks: 31 },
          { date: today, views: 440, clicks: 31 },
        ],
        recentVisits: [
          { id: 'v-1', timestamp: new Date(Date.now() - 1000 * 60 * 15).toISOString(), referrer: 'Certificate Verification Hub', device: 'Mobile Android', location: 'Soweto, Gauteng' },
          { id: 'v-2', timestamp: new Date(Date.now() - 1000 * 60 * 45).toISOString(), referrer: 'Township Trade Directory', device: 'Desktop Chrome', location: 'Khayelitsha, Western Cape' },
          { id: 'v-3', timestamp: new Date(Date.now() - 1000 * 60 * 120).toISOString(), referrer: 'Procurement Exchange', device: 'Mobile iOS', location: 'Umlazi, KwaZulu-Natal' }
        ]
      }
    ];

    defaultRecords.forEach(r => this.records.set(r.adId, r));
    this.saveToStorage();
  }

  private saveToStorage() {
    if (typeof window === 'undefined') return;
    try {
      const obj: Record<string, AdAnalyticsRecord> = {};
      this.records.forEach((rec, id) => {
        obj[id] = rec;
      });
      localStorage.setItem(STORAGE_KEY, JSON.stringify(obj));
    } catch (e) {
      console.warn('Failed to save ad analytics to localStorage:', e);
    }
  }

  public recordImpression(adId: string, businessName: string, url: string): AdAnalyticsRecord {
    const today = new Date().toISOString().split('T')[0];
    let record = this.records.get(adId);

    if (!record) {
      record = {
        adId,
        businessName,
        url,
        views: 0,
        clicks: 0,
        lastViewedAt: new Date().toISOString(),
        lastClickedAt: new Date().toISOString(),
        ctr: 0,
        dailyStats: [],
        recentVisits: []
      };
    }

    record.views += 1;
    record.lastViewedAt = new Date().toISOString();
    record.ctr = record.views > 0 ? parseFloat(((record.clicks / record.views) * 100).toFixed(2)) : 0;

    // Update dailyStats
    let dayEntry = record.dailyStats.find(d => d.date === today);
    if (!dayEntry) {
      dayEntry = { date: today, views: 1, clicks: 0 };
      record.dailyStats.push(dayEntry);
    } else {
      dayEntry.views += 1;
    }

    if (record.dailyStats.length > 30) {
      record.dailyStats = record.dailyStats.slice(-30);
    }

    this.records.set(adId, record);
    this.saveToStorage();
    return record;
  }

  public recordClick(adId: string, businessName: string, url: string, referrer = 'SMME411 Partner Strip'): AdAnalyticsRecord {
    const today = new Date().toISOString().split('T')[0];
    let record = this.records.get(adId);

    if (!record) {
      record = this.recordImpression(adId, businessName, url);
    }

    record.clicks += 1;
    record.lastClickedAt = new Date().toISOString();
    record.ctr = record.views > 0 ? parseFloat(((record.clicks / record.views) * 100).toFixed(2)) : 100;

    // Update dailyStats
    let dayEntry = record.dailyStats.find(d => d.date === today);
    if (!dayEntry) {
      dayEntry = { date: today, views: 1, clicks: 1 };
      record.dailyStats.push(dayEntry);
    } else {
      dayEntry.clicks += 1;
    }

    // Add recent visit record. Device is real (derived from the clicking
    // browser's own navigator.userAgent); location has no real signal
    // available here, so it's labeled honestly rather than assigned a
    // random township -- this used to inject a fake location AND device
    // into every real sponsor click shown to paying sponsors as if it were
    // genuine visitor analytics.
    const dev = typeof navigator !== 'undefined' && navigator.userAgent
      ? detectDeviceFromUserAgent(navigator.userAgent)
      : 'Unknown Device';

    record.recentVisits.unshift({
      id: `v-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
      timestamp: new Date().toISOString(),
      referrer,
      device: dev,
      location: 'Not tracked'
    });

    if (record.recentVisits.length > 20) {
      record.recentVisits = record.recentVisits.slice(0, 20);
    }

    this.records.set(adId, record);
    this.saveToStorage();
    return record;
  }

  public getAnalytics(adId: string): AdAnalyticsRecord | null {
    return this.records.get(adId) || null;
  }

  public getAllAnalytics(): AdAnalyticsRecord[] {
    return Array.from(this.records.values());
  }

  public generateAutomatedReportPDF(adId: string): boolean {
    const record = this.records.get(adId);
    if (!record) return false;

    try {
      const doc = new jsPDF();

      // Header Banner
      doc.setFillColor(15, 23, 42); // slate-900
      doc.rect(0, 0, 210, 40, 'F');

      doc.setTextColor(255, 255, 255);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(18);
      doc.text('SMME411 ADVERTISEMENT PERFORMANCE REPORT', 14, 20);

      doc.setFontSize(10);
      doc.setTextColor(129, 140, 248); // indigo-400
      doc.text('AUTOMATED TRAFFIC & VISIT AUDIT LEDGER', 14, 28);

      // Business Info Block
      doc.setTextColor(15, 23, 42);
      doc.setFontSize(14);
      doc.text(record.businessName.toUpperCase(), 14, 52);

      doc.setFontSize(9);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(100, 116, 139);
      doc.text(`Target URL: ${record.url}`, 14, 58);
      doc.text(`Report Generated: ${new Date().toLocaleString()}`, 14, 63);
      doc.text(`Ad ID: ${record.adId}`, 14, 68);

      // Metric Summary Boxes
      doc.setDrawColor(226, 232, 240);
      
      // Box 1: Views
      doc.setFillColor(248, 250, 252);
      doc.roundedRect(14, 75, 55, 30, 3, 3, 'FD');
      doc.setFontSize(8);
      doc.setTextColor(100, 116, 139);
      doc.text('TOTAL AD IMPRESSIONS', 18, 83);
      doc.setFontSize(16);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(15, 23, 42);
      doc.text(record.views.toLocaleString(), 18, 97);

      // Box 2: Clicks
      doc.setFillColor(248, 250, 252);
      doc.roundedRect(77, 75, 55, 30, 3, 3, 'FD');
      doc.setFontSize(8);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(100, 116, 139);
      doc.text('DIRECT WEB VISITS', 81, 83);
      doc.setFontSize(16);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(16, 185, 129); // emerald-500
      doc.text(record.clicks.toLocaleString(), 81, 97);

      // Box 3: CTR %
      doc.setFillColor(248, 250, 252);
      doc.roundedRect(140, 75, 55, 30, 3, 3, 'FD');
      doc.setFontSize(8);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(100, 116, 139);
      doc.text('CLICK-THROUGH RATE', 144, 83);
      doc.setFontSize(16);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(99, 102, 241); // indigo-500
      doc.text(`${record.ctr.toFixed(1)}%`, 144, 97);

      // Recent Visit Log Table
      doc.setFontSize(11);
      doc.setTextColor(15, 23, 42);
      doc.text('Recent Direct Visits & Referral Traffic', 14, 120);

      doc.setFillColor(241, 245, 249);
      doc.rect(14, 125, 182, 8, 'F');
      doc.setFontSize(8);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(71, 85, 105);
      doc.text('TIMESTAMP', 18, 130);
      doc.text('REFERRING SOURCE', 70, 130);
      doc.text('DEVICE', 130, 130);
      doc.text('LOCATION', 165, 130);

      let y = 140;
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(51, 65, 85);

      const visitsToPrint = record.recentVisits.slice(0, 10);
      visitsToPrint.forEach((v) => {
        doc.text(new Date(v.timestamp).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' }), 18, y);
        doc.text(v.referrer.slice(0, 28), 70, y);
        doc.text(v.device, 130, y);
        doc.text(v.location, 165, y);
        y += 7;
      });

      // Footer
      doc.setFontSize(8);
      doc.setTextColor(148, 163, 184);
      doc.text('SMME411 Trust Network — Automated Partner Ad Performance Report', 14, 280);

      doc.save(`SMME411_AdReport_${record.businessName.replace(/\s+/g, '_')}.pdf`);
      return true;
    } catch (e) {
      console.error('Failed to generate automated PDF report:', e);
      return false;
    }
  }
}

export const adAnalyticsDB = new AdAnalyticsDB();
