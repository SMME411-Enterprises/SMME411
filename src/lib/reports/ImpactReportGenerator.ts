import { createServerSupabaseClient } from '../supabase/serverClient';
import { jsPDF } from 'jspdf';

const supabase = createServerSupabaseClient();

export class ImpactReportGenerator {
  
  async generateReport(period: 'monthly' | 'quarterly' | 'annual'): Promise<Uint8Array> {
    const data = await this.collectImpactData(period);
    
    const doc = new jsPDF();
    
    // Title
    doc.setFontSize(24);
    doc.setTextColor(5, 150, 105);
    doc.text('SMME411 Impact Report', 105, 30, { align: 'center' });
    
    doc.setFontSize(12);
    doc.setTextColor(100, 100, 100);
    doc.text(`Period: ${this.getPeriodLabel(period)}`, 105, 45, { align: 'center' });
    
    // Summary stats
    doc.setFontSize(14);
    doc.setTextColor(0, 0, 0);
    doc.text('Key Metrics', 20, 70);
    
    const metrics = [
      ['Businesses Onboarded', data.businessesOnboarded.toLocaleString()],
      ['Businesses Formalized', data.businessesFormalized.toLocaleString()],
      ['Jobs Created', data.jobsCreated.toLocaleString()],
      ['Funding Unlocked', `R ${(data.fundingUnlocked / 1000000).toFixed(1)}M`],
      ['Compliance Achieved', `${data.complianceRate}%`],
      ['Townships Reached', data.townshipsReached.toLocaleString()]
    ];
    
    (doc as any).autoTable({
      startY: 80,
      head: [['Metric', 'Value']],
      body: metrics,
      theme: 'striped',
      headStyles: { fillColor: [5, 150, 105] }
    });
    
    // Footer
    const pageCount = doc.getNumberOfPages();
    for (let i = 1; i <= pageCount; i++) {
      doc.setPage(i);
      doc.setFontSize(8);
      doc.setTextColor(150, 150, 150);
      doc.text(
        `Generated: ${new Date().toLocaleDateString()} | SMME411 Impact Report`,
        105,
        285,
        { align: 'center' }
      );
    }
    
    return new Uint8Array(doc.output('arraybuffer'));
  }
  
  private async collectImpactData(period: string) {
    // Calculate date range
    const startDate = new Date();
    
    switch (period) {
      case 'monthly':
        startDate.setMonth(startDate.getMonth() - 1);
        break;
      case 'quarterly':
        startDate.setMonth(startDate.getMonth() - 3);
        break;
      case 'annual':
        startDate.setFullYear(startDate.getFullYear() - 1);
        break;
    }
    
    // Query data from impact warehouse
    const { data: registrations } = await supabase
      .from('fact_business_registrations')
      .select('*');

    const { data: funding } = await supabase
      .from('fact_business_funding')
      .select('*');

    const { data: jobs } = await supabase
      .from('fact_jobs_created')
      .select('*');

    const { data: businesses } = await supabase
      .from('businesses')
      .select('location, verification_state');

    const totalFunding = (funding || [])
      .filter((f: any) => f.status === 'approved')
      .reduce((sum: number, f: any) => sum + (Number(f.amount) || 0), 0);

    const totalBusinesses = (businesses || []).length;
    const verifiedBusinesses = (businesses || []).filter((b: any) => b.verification_state === 'fully_verified').length;
    const distinctTownships = new Set((businesses || []).map((b: any) => b.location).filter(Boolean)).size;

    return {
      businessesOnboarded: (registrations || []).length,
      businessesFormalized: (registrations || []).filter((r: any) => r.registration_type === 'registered').length,
      jobsCreated: (jobs || []).length,
      fundingUnlocked: totalFunding,
      complianceRate: totalBusinesses > 0 ? Math.round((verifiedBusinesses / totalBusinesses) * 100) : 0,
      townshipsReached: distinctTownships
    };
  }
  
  private getPeriodLabel(period: string): string {
    switch (period) {
      case 'monthly': return 'Last 30 Days';
      case 'quarterly': return 'Last Quarter';
      case 'annual': return 'Last 12 Months';
      default: return period;
    }
  }
}
