// src/lib/tenant/TenantContext.ts
import { supabase } from '../db/supabase';

export interface NextRequest {
  headers: {
    get(name: string): string | null;
  };
}

export class NextResponse {
  static next() {
    return { status: 200, message: "OK" };
  }
}

export class TenantContext {
  
  private async getBusiness(businessId: string): Promise<any> {
    const { data } = await supabase
      .from('businesses')
      .select('*')
      .eq('id', businessId)
      .single();
    
    // Fallback if no business or tenant_id exists yet in the database simulation
    if (!data) {
      return { id: businessId, tenant_id: 'default-tenant-uuid' };
    }
    return data;
  }

  async setTenant(businessId: string): Promise<void> {
    const business = await this.getBusiness(businessId);
    await supabase.rpc('set_tenant_context', { tenant_id: business.tenant_id || 'default-tenant-uuid' });
    
    // Store in session for subsequent requests
    sessionStorage.setItem('tenantId', business.tenant_id || 'default-tenant-uuid');
  }
  
  // ALL queries MUST include tenant filter
  async getSales(businessId: string) {
    const tenantId = sessionStorage.getItem('tenantId') || 'default-tenant-uuid';
    return await supabase
      .from('sales')
      .select('*')
      .eq('tenant_id', tenantId)
      .eq('business_id', businessId);
  }
  
  // Middleware to enforce tenant isolation
  async middleware(req: NextRequest) {
    const tenantId = req.headers.get('x-tenant-id');
    if (!tenantId) {
      return new Response('Tenant ID required', { status: 401 });
    }
    
    // Set tenant context for this request
    await supabase.rpc('set_tenant_context', { tenant_id: tenantId });
    
    return NextResponse.next();
  }
}
