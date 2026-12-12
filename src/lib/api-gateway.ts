// src/lib/api-gateway.ts
/**
 * Central API Gateway for the browser-side admin panel
 * (src/components/dashboard/CentralAPIGateway.tsx).
 *
 * Calls the real backend/routes/ai.js /gemini/admin/* endpoints over HTTP
 * via the authenticated api client, rather than constructing
 * GeminiFileSearchService/BusinessSearchIntegration directly -- those two
 * classes are server-only (real Gemini + Supabase service-role credentials),
 * and constructing them in a browser bundle silently degraded every call
 * here to the offline heuristic fallback instead of the real File Search
 * Tool, since GEMINI_API_KEY is never actually available client-side.
 */
import { api } from './api/APIClient';
import type { SearchResult, QAResponse, IndexedFile, FileStats } from './gemini/file-search-service';

export class APIGatewayController {
  private static instance: APIGatewayController;

  private constructor() {}

  public static getInstance(): APIGatewayController {
    if (!APIGatewayController.instance) {
      APIGatewayController.instance = new APIGatewayController();
    }
    return APIGatewayController.instance;
  }

  public async searchBusinesses(query: string): Promise<SearchResult[]> {
    const res = await api.post<{ success: boolean; results: SearchResult[] }>('/gemini/admin/search-businesses', { query });
    return res.results;
  }

  public async askBusinessQuestion(businessId: string, question: string): Promise<QAResponse> {
    const res = await api.post<{ success: boolean } & QAResponse>('/gemini/admin/ask', { businessId, question });
    return res;
  }

  public async indexFile(content: string, fileName: string, fileType: string): Promise<{ success: boolean; fileId: string; tokenCount: number }> {
    return api.post('/gemini/admin/index', { content, fileName, fileType });
  }

  public async listFiles(): Promise<IndexedFile[]> {
    const res = await api.get<{ success: boolean; files: IndexedFile[] }>('/gemini/admin/files');
    return res.files;
  }

  public async getFileStats(): Promise<FileStats> {
    const res = await api.get<{ success: boolean; stats: FileStats }>('/gemini/admin/stats');
    return res.stats;
  }

  public async deleteFile(fileId: string): Promise<void> {
    await api.delete(`/gemini/admin/files/${encodeURIComponent(fileId)}`);
  }
}

export const apiGateway = APIGatewayController.getInstance();
export default apiGateway;
