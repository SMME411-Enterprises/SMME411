// src/lib/api-gateway.ts
/**
 * Central API Gateway & AI Service Orchestrator
 * Connects GeminiFileSearchService, BusinessSearchIntegration, and system endpoints.
 */
import { GeminiFileSearchService, SearchResult, QAResponse, IndexedFile, FileStats } from './gemini/file-search-service';
import { BusinessSearchIntegration } from './gemini/business-integration';

export class APIGatewayController {
  private static instance: APIGatewayController;
  public fileSearchService: GeminiFileSearchService;
  public businessSearchIntegration: BusinessSearchIntegration;

  private constructor() {
    this.fileSearchService = new GeminiFileSearchService();
    this.businessSearchIntegration = new BusinessSearchIntegration();
  }

  public static getInstance(): APIGatewayController {
    if (!APIGatewayController.instance) {
      APIGatewayController.instance = new APIGatewayController();
    }
    return APIGatewayController.instance;
  }

  // Orchestrated Business Search
  public async searchBusinesses(query: string): Promise<SearchResult[]> {
    return this.businessSearchIntegration.searchBusinesses(query);
  }

  // Orchestrated AI Advisor Q&A
  public async askBusinessQuestion(businessId: string, question: string): Promise<QAResponse> {
    return this.businessSearchIntegration.askBusinessQuestion(businessId, question);
  }

  // Index document into search engine
  public async indexFile(content: string, fileName: string, fileType: any) {
    return this.fileSearchService.indexFile(content, fileName, fileType);
  }

  // List indexed files
  public async listFiles(): Promise<IndexedFile[]> {
    return this.fileSearchService.listFiles();
  }

  // Get indexing statistics
  public async getFileStats(): Promise<FileStats> {
    return this.fileSearchService.getFileStats();
  }
}

export const apiGateway = APIGatewayController.getInstance();
export default apiGateway;
