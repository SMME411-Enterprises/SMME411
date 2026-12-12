// src/lib/gemini/business-integration.ts
//
// Server-only, same as GeminiFileSearchService -- used by
// backend/routes/ai.js's /gemini/admin/* routes, not constructed directly
// in the browser.
import { GeminiFileSearchService, SearchResult, QAResponse } from './file-search-service';
import { createServerSupabaseClient } from '../supabase/serverClient';

const supabase = createServerSupabaseClient();

export class BusinessNotFoundError extends Error {
  constructor(businessId: string) {
    super(`No business found with id ${businessId}`);
    this.name = 'BusinessNotFoundError';
  }
}

export class BusinessSearchIntegration {
  private searchService: GeminiFileSearchService;

  constructor() {
    this.searchService = new GeminiFileSearchService();
  }

  // ==========================================
  // INDEX BUSINESS DATA
  // ==========================================
  async indexBusinessProfile(businessId: string): Promise<void> {
    const business = await this.getBusinessData(businessId);
    
    const profileText = `
      Business Name: ${business.business_name || 'Township Merchant'}
      Owner: ${business.owner_name || 'Owner'}
      Industry: ${business.sector || 'Retail'}
      Location: ${business.province || 'Gauteng'}, ${business.city || 'Johannesburg'}
      Description: ${business.description || ''}
      Products/Services: ${Array.isArray(business.products) ? business.products.join(', ') : ''}
      Trust Score: ${business.trust_score || 0}
      Verification Status: ${business.verification_status || 'verified'}
      Employees: ${business.employees || 1}
      Revenue: R${business.monthly_revenue || 0}
      Founded: ${business.created_at || new Date().toISOString()}
    `;

    await this.searchService.indexFile(
      profileText,
      `business_${businessId}_profile.txt`,
      'business_profile',
      businessId
    );
  }

  // ==========================================
  // SEARCH BUSINESSES
  // ==========================================
  async searchBusinesses(query: string, _filters?: any): Promise<SearchResult[]> {
    const results = await this.searchService.searchFiles(query, {
      fileTypes: ['business_profile'],
      limit: 20
    });

    const enriched = await Promise.all(
      results.map(async (result) => {
        const businessId = this.extractBusinessId(result.fileName);
        let business = null;
        if (businessId) {
          try {
            business = await this.getBusinessData(businessId);
          } catch (e) {
            // The indexed profile outlived the real business record (e.g.
            // deleted account) -- drop the enrichment rather than attach
            // a fabricated one; the search result itself is still real.
            business = null;
          }
        }
        return {
          ...result,
          business
        };
      })
    );

    return enriched;
  }

  // ==========================================
  // BUSINESS INTELLIGENCE
  // ==========================================
  async askBusinessQuestion(businessId: string, question: string): Promise<QAResponse> {
    const business = await this.getBusinessData(businessId);
    const context = `
      Business: ${business.business_name || 'SMME Enterprise'}
      Industry: ${business.sector || 'General'}
      Location: ${business.province || 'Gauteng'}
      Trust Score: ${business.trust_score || 750}
      Revenue: R${business.monthly_revenue || 15000}
    `;

    return await this.searchService.askQuestion(question, {
      businessId,
      context,
      includeSources: true
    });
  }

  private extractBusinessId(fileName: string): string {
    const match = fileName.match(/business_([^_]+)_/);
    return match ? match[1] : '';
  }

  // Throws BusinessNotFoundError (rather than returning a plausible-looking
  // fake business) when the lookup fails or the business doesn't exist --
  // a silent fallback here used to get fed to Gemini as real context and
  // attached to real search results as if it were the real business.
  private async getBusinessData(businessId: string): Promise<any> {
    const { data, error } = await supabase
      .from('businesses')
      .select('*')
      .eq('id', businessId)
      .single();

    if (error || !data) {
      throw new BusinessNotFoundError(businessId);
    }
    return data;
  }
}
