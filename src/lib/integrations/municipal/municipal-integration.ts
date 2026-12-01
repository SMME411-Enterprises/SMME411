import { createServerSupabaseClient } from '../../supabase/serverClient';

export interface Municipality {
  id: string;
  name: string;
  province: string;
  code: string;
  district: string;
  services: string[];
  apiBase?: string;
}

export interface BusinessLicence {
  id: string;
  businessId: string;
  municipalityId: string;
  licenceNumber: string;
  type: 'informal' | 'food' | 'liquor' | 'zoning' | 'general';
  issuedDate: Date;
  expiryDate: Date;
  status: 'active' | 'expired' | 'suspended' | 'pending' | 'draft';
  fee: number;
}

export interface MunicipalService {
  id: string;
  name: string;
  description: string;
  category: 'licensing' | 'permits' | 'registration' | 'compliance';
  applyUrl: string;
  fees: number[];
}

export interface LicenseApplication {
  id: string;
  businessId: string;
  municipalityId: string;
  licenceType: 'informal' | 'food' | 'liquor' | 'zoning' | 'general';
  stage: 'documents' | 'geotagging' | 'inspection' | 'payment' | 'issued';
  status: 'pending' | 'approved' | 'rejected' | 'in_progress';
  documents: {
    cipcVerified: boolean;
    identityVerified: boolean;
    addressVerified: boolean;
  };
  locationData?: {
    latitude: number;
    longitude: number;
    wardCell: string;
  };
  captainInspection: {
    requested: boolean;
    captainId?: string;
    completed: boolean;
    notes?: string;
  };
  paymentStatus: 'unpaid' | 'paid';
  feeAmount: number;
  createdAt: Date;
}

export class MunicipalIntegration {
  private supabase: any;
  private municipalities: Municipality[] = [];

  constructor() {
    this.supabase = createServerSupabaseClient();
    this.loadMunicipalities();
  }

  private loadMunicipalities(): void {
    // South African Municipalities
    this.municipalities = [
      { 
        id: 'cpt', 
        name: 'City of Cape Town', 
        province: 'Western Cape', 
        code: 'CPT',
        district: 'City of Cape Town',
        services: ['licensing', 'permits', 'registration']
      },
      { 
        id: 'jhb', 
        name: 'City of Johannesburg', 
        province: 'Gauteng', 
        code: 'JHB',
        district: 'City of Johannesburg',
        services: ['licensing', 'permits', 'registration']
      },
      { 
        id: 'etu', 
        name: 'eThekwini', 
        province: 'KwaZulu-Natal', 
        code: 'ETU',
        district: 'eThekwini',
        services: ['licensing', 'permits', 'registration']
      },
      { 
        id: 'tsh', 
        name: 'City of Tshwane', 
        province: 'Gauteng', 
        code: 'TSH',
        district: 'City of Tshwane',
        services: ['licensing', 'permits', 'registration']
      },
      { 
        id: 'nmb', 
        name: 'Nelson Mandela Bay', 
        province: 'Eastern Cape', 
        code: 'NMB',
        district: 'Nelson Mandela Bay',
        services: ['licensing', 'permits', 'registration']
      }
    ];
  }

  async getMunicipalities(province?: string): Promise<Municipality[]> {
    if (province) {
      return this.municipalities.filter(m => m.province === province);
    }
    return this.municipalities;
  }

  async getMunicipality(id: string): Promise<Municipality | null> {
    return this.municipalities.find(m => m.id === id) || null;
  }

  async getMunicipalServices(municipalityId: string): Promise<MunicipalService[]> {
    return [
      {
        id: 'informal',
        name: 'Informal Trading Permit',
        description: 'Permit for township street vendors and spaza container retailers',
        category: 'licensing',
        applyUrl: `https://${municipalityId}.gov.za/informal-permit`,
        fees: [120, 250]
      },
      {
        id: 'food',
        name: 'Food Handling Certificate',
        description: 'Acceptability certificate for preparing/selling foodstuff legally',
        category: 'permits',
        applyUrl: `https://${municipalityId}.gov.za/food-certificate`,
        fees: [180, 350]
      },
      {
        id: 'zoning',
        name: 'Spatial Zoning Consent',
        description: 'Bylaw departure or consent use for residential land trading',
        category: 'compliance',
        applyUrl: `https://${municipalityId}.gov.za/zoning-departure`,
        fees: [300, 600]
      },
      {
        id: 'general',
        name: 'General operating License',
        description: 'Commercial operating authorization for formal enterprises',
        category: 'licensing',
        applyUrl: `https://${municipalityId}.gov.za/general-license`,
        fees: [250, 500]
      }
    ];
  }

  async applyForLicence(
    businessId: string,
    municipalityId: string,
    licenceType: string,
    applicationData: any
  ): Promise<{ success: boolean; applicationId: string; message: string }> {
    const applicationId = `LIC-${Date.now()}-${municipalityId.toUpperCase()}`;

    const { error } = await this.supabase
      .from('licence_applications')
      .insert({
        business_id: businessId,
        municipality_id: municipalityId,
        licence_type: licenceType,
        application_data: applicationData,
        status: 'pending',
        application_id: applicationId,
        created_at: new Date()
      });

    if (error) {
      throw new Error(`Failed to submit licence application: ${error.message}`);
    }

    return {
      success: true,
      applicationId,
      message: 'Licence application submitted. A municipal reviewer will approve or reject it -- there is no automatic approval.'
    };
  }

  async getLicenceStatus(businessId: string): Promise<any[]> {
    const { data, error } = await this.supabase
      .from('licence_applications')
      .select('*')
      .eq('business_id', businessId)
      .order('created_at', { ascending: false });

    if (error) {
      return [];
    }

    return data || [];
  }

  // Admin-side review queue -- there is no real per-municipality staff
  // identity/tenant mapping yet (see MunicipalityOS.tsx's own disclosure
  // that municipality-to-business linkage isn't built out), so this lists
  // across all municipalities rather than pretending to scope to "your"
  // municipality. Gated by requireAdminRole in backend/routes/municipal.js,
  // same as the funder/disbursement admin actions elsewhere in this app.
  // This used to run with no .limit()/.range() at all -- fine for a demo
  // with a handful of seeded applications, but a municipality's admin
  // review queue would degrade badly (and eventually hit PostgREST's own
  // 1000-row cap) once real permit applications number in the hundreds.
  // Paginated by default; a caller that genuinely needs everything (there
  // is none today) can still pass a large limit explicitly.
  async listLicenceApplications(filter?: { status?: string; limit?: number; offset?: number }): Promise<any[]> {
    const limit = Math.min(Math.max(Number(filter?.limit) || 50, 1), 200);
    const offset = Math.max(Number(filter?.offset) || 0, 0);

    let query = this.supabase
      .from('licence_applications')
      .select('*, businesses(business_name, location)')
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1);

    if (filter?.status) {
      query = query.eq('status', filter.status);
    }

    const { data, error } = await query;
    if (error) {
      throw new Error(`Failed to list licence applications: ${error.message}`);
    }
    return data || [];
  }

  // The only place any licence_applications.status row ever actually
  // changes out of 'pending' -- previously nothing did, so every real
  // application submitted through applyForLicence() above was stuck
  // pending forever regardless of what a municipality decided in the real
  // world. Admin-gated for now (see listLicenceApplications comment).
  async decideLicenceApplication(
    applicationId: string,
    decision: 'approved' | 'rejected',
    decidedBy: string,
    notes?: string
  ): Promise<{ success: boolean; application: any }> {
    const { data: existing } = await this.supabase
      .from('licence_applications')
      .select('*')
      .eq('application_id', applicationId)
      .maybeSingle();

    if (!existing) {
      throw new Error(`Licence application "${applicationId}" was not found.`);
    }
    if (existing.status !== 'pending') {
      throw new Error(`Licence application "${applicationId}" has already been ${existing.status}.`);
    }

    const { data, error } = await this.supabase
      .from('licence_applications')
      .update({
        status: decision,
        decision_notes: notes || null,
        decided_by: decidedBy,
        decided_at: new Date()
      })
      .eq('application_id', applicationId)
      .select()
      .single();

    if (error) {
      throw new Error(`Failed to record decision: ${error.message}`);
    }

    return { success: true, application: data };
  }

  async getMunicipalCompliance(businessId: string): Promise<{
    compliant: boolean;
    items: Array<{ name: string; status: 'compliant' | 'non-compliant' | 'pending' }>;
  }> {
    // Get business location
    const { data: business } = await this.supabase
      .from('businesses')
      .select('province, city')
      .eq('id', businessId)
      .single();

    // Only Business Licence is actually checked against real data below.
    // Zoning Permit / Health Certificate / Fire Safety used to be listed
    // here too, hardcoded to 'pending' forever with no real check behind
    // them -- since `compliant` required every item to be 'compliant',
    // that made full compliance permanently unreachable while looking like
    // three real, ongoing checks. Only listing what this integration
    // actually verifies.
    const items: Array<{ name: string; status: 'compliant' | 'non-compliant' | 'pending' }> = [
      { name: 'Business Licence', status: 'pending' }
    ];

    if (!business) {
      return { compliant: false, items };
    }

    // Check actual status from database
    const licences = await this.getLicenceStatus(businessId);
    if (licences.length > 0) {
      const active = licences.some(l => l.status === 'approved');
      items[0].status = active ? 'compliant' : 'non-compliant';
    }

    return {
      compliant: items.every(i => i.status === 'compliant'),
      items
    };
  }
}
