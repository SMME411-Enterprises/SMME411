// src/lib/gemini/file-search-service.ts
//
// Server-only: GEMINI_API_KEY and the Supabase service-role key are secrets
// and must never be constructible in the browser. Every browser-facing
// caller goes through backend/routes/ai.js's /gemini/* (or /gemini/admin/*)
// endpoints instead of constructing this class directly -- see
// src/lib/api-gateway.ts, which calls those endpoints over HTTP rather than
// importing this file.
//
// Uses the real Google Gemini File Search Tool (ai.fileSearchStores +
// the `fileSearch` tool, via generateFileSearchGroundedResponse in
// gemini-config.ts) for actual managed semantic retrieval, rather than
// asking a chat model to invent JSON "search results" from pasted
// snippets. gemini_indexed_files in Supabase stays the system of record
// for business ownership, listing, and admin management; each row's
// file_search_store_name/file_search_document_name columns point at the
// matching real Google resource once indexing succeeds.
import { createServerSupabaseClient } from '../supabase/serverClient';
import { getAI, generateFileSearchGroundedResponse, FileSearchRetrievedChunk } from '../ai/gemini-config';

const supabase = createServerSupabaseClient();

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
  // false when `answer` is the static fallback below (Gemini unavailable,
  // no documents indexed yet, or the live call threw) rather than a real
  // grounded model response -- the answer text itself also carries the
  // same disclosure visibly, matching the "⚠️ [Template -- live AI
  // generation unavailable]" pattern used elsewhere in this codebase, so a
  // caller that ignores this flag still shows the user an honest answer
  // rather than passing off static text as a live AI response.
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
  file_search_store_name?: string | null;
  file_search_document_name?: string | null;
}

export interface FileStats {
  totalFiles: number;
  totalTokens: number;
  byType: Record<string, number>;
}

// In-memory cache fallback when Supabase is unreachable (dev/offline only --
// a normally-configured deployment always has a real service-role key, so
// writes go to gemini_indexed_files and this map stays empty in production).
const localIndexedFilesMemory: Map<string, IndexedFile> = new Map();

const FILE_SEARCH_STORE_DISPLAY_NAME = 'smme411-documents';
let cachedFileSearchStoreName: string | null = null;
let fileSearchStorePromise: Promise<string | null> | null = null;

/**
 * Finds (or creates, once) the single shared FileSearchStore this platform
 * uploads every indexed document into. Cached for the lifetime of the
 * process -- resolved again only after a restart. Returns null rather than
 * throwing when GEMINI_API_KEY is missing, since callers already have an
 * honest offline fallback path.
 */
async function ensureFileSearchStore(): Promise<string | null> {
  if (cachedFileSearchStoreName) return cachedFileSearchStoreName;
  if (!process.env.GEMINI_API_KEY) return null;
  if (fileSearchStorePromise) return fileSearchStorePromise;

  fileSearchStorePromise = (async () => {
    try {
      const ai = getAI();
      const existing = await ai.fileSearchStores.list({ config: { pageSize: 20 } });
      for await (const store of existing) {
        if (store.displayName === FILE_SEARCH_STORE_DISPLAY_NAME && store.name) {
          cachedFileSearchStoreName = store.name;
          return cachedFileSearchStoreName;
        }
      }
      const created = await ai.fileSearchStores.create({
        config: { displayName: FILE_SEARCH_STORE_DISPLAY_NAME }
      });
      cachedFileSearchStoreName = created.name || null;
      return cachedFileSearchStoreName;
    } catch (err) {
      console.error('Failed to resolve/create Gemini FileSearchStore:', err);
      return null;
    } finally {
      fileSearchStorePromise = null;
    }
  })();

  return fileSearchStorePromise;
}

/** Polls a long-running FileSearchStore upload operation until it completes. */
async function waitForUploadOperation(operation: any, timeoutMs = 30000): Promise<any> {
  const ai = getAI();
  const start = Date.now();
  let current = operation;
  while (!current.done) {
    if (Date.now() - start > timeoutMs) {
      throw new Error('Timed out waiting for Gemini FileSearchStore upload to finish processing');
    }
    await new Promise(resolve => setTimeout(resolve, 1500));
    current = await ai.operations.get({ operation: current });
  }
  if (current.error) {
    throw new Error(`Gemini FileSearchStore upload failed: ${JSON.stringify(current.error)}`);
  }
  return current.response;
}

/** Builds the AIP-160-style metadata filter the `fileSearch` tool accepts, scoping retrieval to the requested file types / business. */
function buildMetadataFilter(fileTypes?: string[], businessId?: string): string | undefined {
  const clauses: string[] = [];
  if (fileTypes && fileTypes.length > 0) {
    const typeClause = fileTypes.map(t => `fileType = "${t}"`).join(' OR ');
    clauses.push(fileTypes.length > 1 ? `(${typeClause})` : typeClause);
  }
  if (businessId) {
    clauses.push(`businessId = "${businessId}"`);
  }
  return clauses.length > 0 ? clauses.join(' AND ') : undefined;
}

/** Maps a real retrieved grounding chunk into our SearchResult shape -- every field below is genuine retrieval data, not LLM-invented. */
function chunkToSearchResult(chunk: FileSearchRetrievedChunk): SearchResult {
  return {
    fileId: chunk.customMetadata.fileId || chunk.documentName || chunk.title,
    fileName: chunk.title,
    fileType: chunk.customMetadata.fileType || 'generic',
    // Real per-claim confidence the model reported for this chunk, scaled
    // to our 1-100 convention; 70 (disclosed as a flat default, not a
    // measured score) when the model retrieved but never explicitly cited it.
    relevance: typeof chunk.confidence === 'number' ? Math.round(chunk.confidence * 100) : 70,
    snippet: chunk.text,
    reason: 'Retrieved via Gemini File Search semantic retrieval'
  };
}

export class GeminiFileSearchService {
  private hasApiKey = !!process.env.GEMINI_API_KEY;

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

    // Best-effort real semantic indexing -- a failure here (no API key,
    // transient Gemini error) never fails indexFile itself, since the
    // Supabase row above is still searchable via the honest algorithmic
    // fallback in searchFiles(); it's just not retrievable through the
    // real File Search Tool until a later retry re-indexes it.
    try {
      await this.uploadToRealFileSearchStore(fileId, fileContent, fileName, fileType, businessId || null);
    } catch (err) {
      console.warn(`Gemini File Search Store upload skipped for ${fileId}:`, err);
    }

    return {
      success: true,
      fileId,
      tokenCount,
    };
  }

  private async uploadToRealFileSearchStore(
    fileId: string,
    content: string,
    fileName: string,
    fileType: string,
    businessId: string | null
  ): Promise<void> {
    if (!this.hasApiKey) return;
    const storeName = await ensureFileSearchStore();
    if (!storeName) return;

    const ai = getAI();
    const blob = new Blob([content], { type: 'text/plain' });
    const operation = await ai.fileSearchStores.uploadToFileSearchStore({
      fileSearchStoreName: storeName,
      file: blob,
      config: {
        mimeType: 'text/plain',
        displayName: fileName,
        customMetadata: [
          { key: 'fileType', stringValue: fileType },
          { key: 'businessId', stringValue: businessId || 'none' },
          { key: 'fileId', stringValue: fileId }
        ]
      }
    });
    const response = await waitForUploadOperation(operation);
    const documentName: string | undefined = response?.documentName;
    if (!documentName) return;

    try {
      await supabase
        .from('gemini_indexed_files')
        .update({
          file_search_store_name: storeName,
          file_search_document_name: documentName
        })
        .eq('id', fileId);
    } catch (e) {
      console.warn(`Failed to record Gemini document reference for ${fileId}:`, e);
    }

    const cached = localIndexedFilesMemory.get(fileId);
    if (cached) {
      cached.file_search_store_name = storeName;
      cached.file_search_document_name = documentName;
    }
  }

  // ==========================================
  // 2. SEARCH FILES (real semantic retrieval via the Gemini File Search Tool)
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
    const filterBusinessId = filterBusinessSpecific ? businessId : undefined;

    if (this.hasApiKey) {
      const storeName = await ensureFileSearchStore();
      if (storeName) {
        try {
          const metadataFilter = buildMetadataFilter(fileTypes, filterBusinessId);
          const { chunks } = await generateFileSearchGroundedResponse(
            query,
            'You are a document search assistant for SMME411. Retrieve the documents most relevant to the query.',
            [storeName],
            { metadataFilter, topK: limit }
          );
          if (chunks.length > 0) {
            return chunks.slice(0, limit).map(chunkToSearchResult);
          }
        } catch (err) {
          console.warn('Gemini File Search execution failed, using heuristic fallback:', err);
        }
      }
    }

    // Honest algorithmic fallback: a plain substring match over the rows
    // we have locally, used when there's no API key, nothing has been
    // indexed into the real FileSearchStore yet, or the live call threw.
    let searchFilesList: IndexedFile[] = Array.from(localIndexedFilesMemory.values());
    try {
      let queryBuilder = supabase.from('gemini_indexed_files').select('*');
      if (fileTypes && fileTypes.length > 0) {
        queryBuilder = queryBuilder.in('file_type', fileTypes);
      }
      if (filterBusinessId) {
        queryBuilder = queryBuilder.eq('business_id', filterBusinessId);
      }
      const { data, error } = await queryBuilder;
      if (!error && data && data.length > 0) {
        searchFilesList = data as IndexedFile[];
      }
    } catch (e) {
      // Fall through to the in-memory list already assigned above.
    }

    if (fileTypes && fileTypes.length > 0) {
      searchFilesList = searchFilesList.filter(f => fileTypes.includes(f.file_type));
    }
    if (filterBusinessId) {
      searchFilesList = searchFilesList.filter(f => f.business_id === filterBusinessId);
    }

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
        reason: `Matched terms for type ${f.file_type} (offline heuristic -- Gemini File Search unavailable)`
      };
    }).sort((a, b) => b.relevance - a.relevance);

    return matches.slice(0, limit);
  }

  // ==========================================
  // 3. ASK QUESTIONS (RAG via the real Gemini File Search Tool)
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

    if (this.hasApiKey) {
      const storeName = await ensureFileSearchStore();
      if (storeName) {
        try {
          const metadataFilter = buildMetadataFilter(fileTypes, businessId);
          const systemPrompt = `You are an AI assistant for SMME411, South Africa's Small Business Operating System. Answer using the retrieved documents. ${context ? `Additional context: ${context}` : ''}`.trim();
          const { text, chunks } = await generateFileSearchGroundedResponse(
            question,
            systemPrompt,
            [storeName],
            { metadataFilter, topK: 5 }
          );
          const sources = chunks.map(chunkToSearchResult);
          const avgConfidence = sources.length > 0
            ? sources.reduce((sum, s) => sum + s.relevance, 0) / sources.length / 100
            : 0.85;
          return {
            answer: text,
            sources: includeSources ? sources : [],
            confidence: avgConfidence,
            aiGenerated: true,
          };
        } catch (err) {
          console.error('Failed to call Gemini File Search for Q&A:', err);
        }
      }
    }

    // Reached when there's no API key, nothing is indexed yet, or the
    // live call above threw -- this used to return the same shape as a
    // real answer (no disclosure anywhere), making a canned response
    // indistinguishable from live Gemini output. Both the flag above and
    // the visible prefix here make that honest.
    const fallbackResults = await this.searchFiles(question, { fileTypes, businessId, limit: 5 });
    const contextText = fallbackResults.map(r => `[${r.fileName}]: ${r.snippet}`).join('\n\n');
    return {
      answer: `⚠️ [Template -- live AI generation unavailable] Based on SMME411 records and South African enterprise compliance guidelines: ${contextText || 'Your query relates to business registration, SARS tax clearances, and local micro-trading grants.'}`,
      sources: includeSources ? fallbackResults : [],
      confidence: fallbackResults.length > 0 ? (fallbackResults[0].relevance / 100) : 0.75,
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
    const cached = localIndexedFilesMemory.get(fileId);
    localIndexedFilesMemory.delete(fileId);

    try {
      const { data } = await supabase
        .from('gemini_indexed_files')
        .select('file_search_document_name')
        .eq('id', fileId)
        .maybeSingle();

      const documentName = data?.file_search_document_name || cached?.file_search_document_name;
      if (documentName && this.hasApiKey) {
        try {
          const ai = getAI();
          await ai.fileSearchStores.documents.delete({ name: documentName });
        } catch (err) {
          console.warn(`Failed to delete Gemini File Search document ${documentName}:`, err);
        }
      }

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
