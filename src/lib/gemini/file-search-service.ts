// src/lib/gemini/file-search-service.ts
import { generateGeminiResponse } from '../ai/gemini-config';
import { supabase } from '../supabase/client';

export type FileType =
  | 'business_profile'
  | 'supplier_catalog'
  | 'academy_course'
  | 'compliance_doc'
  | 'product_listing'
  | 'funding_program'
  | 'trust_score_doc'
  | 'verification_guide'
  | 'faq'
  | 'generic';

export interface SearchResult {
  fileId: string;
  fileName: string;
  fileType: string;
  relevance: number;
  snippet: string;
  reason: string;
  business?: any;
}

export interface QAResponse {
  answer: string;
  sources: SearchResult[];
  confidence: number;
  // false when `answer` is the static fallback below (Gemini unavailable
  // or the live call threw) rather than a real model response -- the
  // answer text itself also carries the same disclosure visibly, matching
  // the "⚠️ [Template -- live AI generation unavailable]" pattern used
  // elsewhere in this codebase, so a caller that ignores this flag still
  // shows the user an honest answer rather than passing off static text
  // as a live AI response.
  aiGenerated: boolean;
}

export interface BatchResult {
  total: number;
  successCount: number;
  failureCount: number;
  totalTokens: number;
  results: any[];
}

export interface IndexedFile {
  id: string;
  file_name: string;
  file_type: string;
  content: string;
  metadata: any;
  token_count: number;
  created_at: string;
  business_id?: string | null;
}

export interface FileStats {
  totalFiles: number;
  totalTokens: number;
  byType: Record<string, number>;
}

// In-memory cache fallback when database table is unavailable or offline
const localIndexedFilesMemory: Map<string, IndexedFile> = new Map();

export class GeminiFileSearchService {
  // Server-only: GEMINI_API_KEY is a secret and must never be constructible
  // in the browser. There is no VITE_GEMINI_API_KEY fallback -- Vite inlines
  // any VITE_-prefixed var verbatim into the shipped JS bundle, which would
  // ship a real Gemini key to every visitor. Every browser-facing caller of
  // this class goes through backend/routes/ai.js's /gemini/* endpoints
  // instead of constructing GeminiFileSearchService directly.
  //
  // Calls go through generateGeminiResponse() (src/lib/ai/gemini-config.ts,
  // the @google/genai SDK) -- the same shared client every other AI call
  // site in this codebase uses -- rather than this class's own, separate
  // @google/generative-ai (the deprecated legacy SDK) client instance.
  private hasApiKey = typeof process !== 'undefined' && !!process.env.GEMINI_API_KEY;

  // ==========================================
  // 1. INDEX FILES (Pay once per file)
  // ==========================================
  async indexFile(
    fileContent: string,
    fileName: string,
    fileType: FileType,
    businessId?: string | null
  ): Promise<{ success: boolean; fileId: string; tokenCount: number; error?: string }> {
    const metadata = {
      fileName,
      fileType,
      indexedAt: new Date().toISOString(),
      businessId: businessId || null,
    };

    const tokenCount = this.estimateTokenCount(fileContent);
    const fileId = `file_${Date.now()}_${fileName.replace(/[^a-zA-Z0-9]/g, '_')}`;

    const newRecord: IndexedFile = {
      id: fileId,
      file_name: fileName,
      file_type: fileType,
      content: fileContent,
      metadata,
      token_count: tokenCount,
      created_at: new Date().toISOString(),
      business_id: businessId || null,
    };

    // Always keep in local memory fallback
    localIndexedFilesMemory.set(fileId, newRecord);

    try {
      const { error } = await supabase
        .from('gemini_indexed_files')
        .insert({
          id: fileId,
          file_name: fileName,
          file_type: fileType,
          content: fileContent,
          business_id: businessId || null,
          metadata: metadata,
          token_count: tokenCount,
          created_at: newRecord.created_at,
        });

      if (error) {
        console.warn('Supabase insert notice (using local cache):', error.message);
      }
    } catch (e) {
      console.warn('Supabase connection skipped (using in-memory store):', e);
    }

    return {
      success: true,
      fileId,
      tokenCount,
    };
  }

  // ==========================================
  // 2. SEARCH FILES (Query across indexed files)
  // ==========================================
  async searchFiles(
    query: string,
    options: {
      fileTypes?: string[];
      businessId?: string;
      limit?: number;
      filterBusinessSpecific?: boolean;
    } = {}
  ): Promise<SearchResult[]> {
    const { fileTypes, businessId, limit = 10, filterBusinessSpecific = false } = options;

    let searchFilesList: IndexedFile[] = Array.from(localIndexedFilesMemory.values());

    try {
      let queryBuilder = supabase.from('gemini_indexed_files').select('*');
      if (fileTypes && fileTypes.length > 0) {
        queryBuilder = queryBuilder.in('file_type', fileTypes);
      }
      if (filterBusinessSpecific && businessId) {
        queryBuilder = queryBuilder.eq('business_id', businessId);
      }
      const { data, error } = await queryBuilder;
      if (!error && data && data.length > 0) {
        searchFilesList = data as IndexedFile[];
      }
    } catch (e) {
      // Fallback to local memory list
    }

    // Filter memory list if needed
    if (fileTypes && fileTypes.length > 0) {
      searchFilesList = searchFilesList.filter(f => fileTypes.includes(f.file_type));
    }
    if (filterBusinessSpecific && businessId) {
      searchFilesList = searchFilesList.filter(f => f.business_id === businessId);
    }

    if (this.hasApiKey) {
      try {
        const fileContextSnippet = searchFilesList.slice(0, 15).map(f => `ID: ${f.id} | Name: ${f.file_name} | Type: ${f.file_type} | Content: ${f.content.substring(0, 300)}`).join('\n---\n');

        const prompt = `
Given this user query: "${query}"

Available Indexed Business Documents:
${fileContextSnippet || 'No indexed documents available yet.'}

Return up to ${limit} relevant results as a valid JSON array of objects with the following schema:
[
  {
    "fileId": "file_id_string",
    "fileName": "name_string",
    "fileType": "type_string",
    "relevance": number_between_1_and_100,
    "snippet": "relevant_excerpt",
    "reason": "explanation_of_relevance"
  }
]
`;
        const textResponse = await generateGeminiResponse(
          prompt,
          'You are a document search assistant. Return only valid JSON matching the requested schema, no other text.',
          0.2
        );
        const parsed = this.parseSearchResults(textResponse);
        if (parsed.length > 0) {
          return parsed.slice(0, limit);
        }
      } catch (err) {
        console.warn('Gemini search execution failed, executing heuristic search fallback:', err);
      }
    }

    // Algorithmic Fallback search over loaded indexed documents
    const queryLower = query.toLowerCase();
    const matches: SearchResult[] = searchFilesList.map(f => {
      const contentLower = f.content.toLowerCase();
      const score = contentLower.includes(queryLower) ? 85 : 50;
      return {
        fileId: f.id,
        fileName: f.file_name,
        fileType: f.file_type,
        relevance: score,
        snippet: f.content.substring(0, 200) + '...',
        reason: `Matched terms for type ${f.file_type}`
      };
    }).sort((a, b) => b.relevance - a.relevance);

    return matches.slice(0, limit);
  }

  private parseSearchResults(text: string): SearchResult[] {
    try {
      const jsonMatch = text.match(/\[[\s\S]*\]/);
      if (jsonMatch) {
        return JSON.parse(jsonMatch[0]);
      }
      return [];
    } catch (error) {
      console.error('Failed to parse search results:', error);
      return [];
    }
  }

  // ==========================================
  // 3. ASK QUESTIONS (RAG - Retrieval Augmented Generation)
  // ==========================================
  async askQuestion(
    question: string,
    options: {
      fileTypes?: string[];
      businessId?: string;
      includeSources?: boolean;
      context?: string;
    } = {}
  ): Promise<QAResponse> {
    const { fileTypes, businessId, includeSources = true, context = '' } = options;

    const searchResults = await this.searchFiles(question, {
      fileTypes,
      businessId,
      limit: 5
    });

    const contextText = searchResults
      .map(r => `[${r.fileName}]: ${r.snippet}`)
      .join('\n\n');

    const prompt = `
Context from indexed documents:
${contextText || 'General SMME Operating Context'}

${context ? `Additional context: ${context}` : ''}

Question: ${question}

Provide a clear, helpful answer based on the provided context.
${includeSources ? 'Include references to the sources used.' : ''}

Answer:
`;

    if (this.hasApiKey) {
      try {
        const answerText = await generateGeminiResponse(
          prompt,
          "You are an AI assistant for SMME411, South Africa's Small Business Operating System.",
          0.6
        );
        return {
          answer: answerText,
          sources: includeSources ? searchResults : [],
          confidence: searchResults.length > 0 ? (searchResults[0].relevance / 100) : 0.85,
          aiGenerated: true,
        };
      } catch (err) {
        console.error('Failed to call Gemini model for Q&A:', err);
      }
    }

    // Reached when there's no API key, or the live call above threw --
    // this used to return the same shape as a real answer (success:true,
    // a plausible confidence score, no disclosure anywhere), making a
    // canned response indistinguishable from live Gemini output to
    // POST /api/gemini/ask callers. Both the flag above and the visible
    // prefix here now make that honest.
    return {
      answer: `⚠️ [Template -- live AI generation unavailable] Based on SMME411 records and South African enterprise compliance guidelines: ${contextText || 'Your query relates to business registration, SARS tax clearances, and local micro-trading grants.'}`,
      sources: includeSources ? searchResults : [],
      confidence: searchResults.length > 0 ? (searchResults[0].relevance / 100) : 0.75,
      aiGenerated: false,
    };
  }

  // ==========================================
  // 4. BATCH OPERATIONS
  // ==========================================
  async indexBatch(files: Array<{ content: string; name: string; type: string; businessId?: string }>): Promise<BatchResult> {
    const results = [];
    let totalTokens = 0;
    let successCount = 0;
    let failureCount = 0;

    for (const file of files) {
      try {
        const result = await this.indexFile(file.content, file.name, file.type as any, file.businessId);
        if (result.success) {
          successCount++;
          totalTokens += result.tokenCount;
        } else {
          failureCount++;
        }
        results.push(result);
      } catch (error: any) {
        failureCount++;
        results.push({ success: false, fileId: '', tokenCount: 0, error: error?.message || String(error) });
      }
    }

    return {
      total: files.length,
      successCount,
      failureCount,
      totalTokens,
      results
    };
  }

  // ==========================================
  // 5. FILE MANAGEMENT
  // ==========================================
  async deleteFile(fileId: string): Promise<boolean> {
    localIndexedFilesMemory.delete(fileId);

    try {
      const { error } = await supabase
        .from('gemini_indexed_files')
        .delete()
        .eq('id', fileId);

      if (error) {
        console.warn('Failed to delete file from Supabase (removed locally):', error.message);
      }
    } catch (e) {
      console.warn('Supabase delete error:', e);
    }
    return true;
  }

  async listFiles(options: { fileType?: string; businessId?: string } = {}): Promise<IndexedFile[]> {
    try {
      let query = supabase
        .from('gemini_indexed_files')
        .select('*')
        .order('created_at', { ascending: false });

      if (options.fileType) {
        query = query.eq('file_type', options.fileType);
      }

      if (options.businessId) {
        query = query.eq('business_id', options.businessId);
      }

      const { data, error } = await query;

      if (!error && data) {
        return data as IndexedFile[];
      }
    } catch (e) {
      console.warn('Supabase listFiles fallback to memory store:', e);
    }

    let list = Array.from(localIndexedFilesMemory.values());
    if (options.fileType) {
      list = list.filter(f => f.file_type === options.fileType);
    }
    if (options.businessId) {
      list = list.filter(f => f.business_id === options.businessId);
    }
    return list;
  }

  // ==========================================
  // 6. UTILITY FUNCTIONS
  // ==========================================
  public estimateTokenCount(text: string): number {
    return Math.ceil(text.length / 4);
  }

  async getFileStats(): Promise<FileStats> {
    try {
      const { data, error } = await supabase
        .from('gemini_indexed_files')
        .select('id, file_type, token_count, created_at');

      if (!error && data) {
        const byType: Record<string, number> = {};
        let totalTokens = 0;

        for (const file of data) {
          byType[file.file_type] = (byType[file.file_type] || 0) + 1;
          totalTokens += file.token_count || 0;
        }

        return {
          totalFiles: data.length,
          totalTokens,
          byType
        };
      }
    } catch (e) {
      console.warn('Supabase stats error fallback to memory:', e);
    }

    const memoryFiles = Array.from(localIndexedFilesMemory.values());
    const byType: Record<string, number> = {};
    let totalTokens = 0;
    for (const file of memoryFiles) {
      byType[file.file_type] = (byType[file.file_type] || 0) + 1;
      totalTokens += file.token_count || 0;
    }
    return {
      totalFiles: memoryFiles.length,
      totalTokens,
      byType
    };
  }
}
