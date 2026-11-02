// src/components/dashboard/CentralAPIGateway.tsx
import React, { useState, useEffect } from 'react';
import { SearchResult, QAResponse, IndexedFile, FileStats } from '@/lib/gemini/file-search-service';
import { apiGateway } from '@/lib/api-gateway';
import { Search, FileText, Bot, Database, Server, RefreshCw, CheckCircle2, ShieldCheck, Cpu } from 'lucide-react';

export const CentralAPIGateway: React.FC = () => {
  const [fileService] = useState(() => apiGateway.fileSearchService);
  const [businessIntegration] = useState(() => apiGateway.businessSearchIntegration);

  const [query, setQuery] = useState('');
  const [searchResults, setSearchResults] = useState<SearchResult[]>([]);
  const [qaQuestion, setQaQuestion] = useState('');
  const [qaBusinessId, setQaBusinessId] = useState('');
  const [qaResponse, setQaResponse] = useState<QAResponse | null>(null);

  const [indexedFiles, setIndexedFiles] = useState<IndexedFile[]>([]);
  const [fileStats, setFileStats] = useState<FileStats | null>(null);
  const [loading, setLoading] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');

  // Sample index document inputs
  const [newFileName, setNewFileName] = useState('');
  const [newFileContent, setNewFileContent] = useState('');
  const [newFileType, setNewFileType] = useState('business_profile');

  useEffect(() => {
    loadGatewayData();
  }, []);

  const loadGatewayData = async () => {
    setLoading(true);
    try {
      const files = await fileService.listFiles();
      setIndexedFiles(files);
      const stats = await fileService.getFileStats();
      setFileStats(stats);
    } catch (err) {
      console.error('Failed loading gateway data:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;
    setLoading(true);
    try {
      const results = await businessIntegration.searchBusinesses(query);
      setSearchResults(results);
    } catch (err) {
      console.error('Search error:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleAskQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!qaQuestion.trim() || !qaBusinessId.trim()) return;
    setLoading(true);
    try {
      const resp = await businessIntegration.askBusinessQuestion(qaBusinessId.trim(), qaQuestion);
      setQaResponse(resp);
    } catch (err) {
      console.error('Q&A error:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleIndexFile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFileName || !newFileContent) return;
    setLoading(true);
    try {
      const res = await fileService.indexFile(newFileContent, newFileName, newFileType as any);
      if (res.success) {
        setStatusMessage(`Indexed file ${newFileName} successfully (${res.tokenCount} tokens)`);
        setNewFileName('');
        setNewFileContent('');
        await loadGatewayData();
      }
    } catch (err) {
      setStatusMessage('Failed indexing document.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto p-6 space-y-8">
      {/* Header */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Cpu className="w-6 h-6 text-emerald-600" />
            <h1 className="text-2xl font-bold text-slate-900">Central API Gateway & AI Service Dashboard</h1>
          </div>
          <p className="text-sm text-slate-600 mt-1">
            Centralized orchestration engine for Gemini File Search, Business Intelligence, and SQLite Persistent Registry.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
            Gateway Online
          </span>
          <button
            onClick={loadGatewayData}
            className="p-2 text-slate-500 hover:text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
            title="Refresh Services"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex items-center gap-4">
          <div className="p-3 bg-blue-50 text-blue-600 rounded-lg">
            <FileText className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">Indexed Documents</p>
            <p className="text-2xl font-semibold text-slate-900">{fileStats?.totalFiles || indexedFiles.length}</p>
          </div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex items-center gap-4">
          <div className="p-3 bg-purple-50 text-purple-600 rounded-lg">
            <Database className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">Estimated Tokens</p>
            <p className="text-2xl font-semibold text-slate-900">{fileStats?.totalTokens || 0}</p>
          </div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex items-center gap-4">
          <div className="p-3 bg-emerald-50 text-emerald-600 rounded-lg">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">Relational Registry</p>
            <p className="text-2xl font-semibold text-slate-900">SQLite Active</p>
          </div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex items-center gap-4">
          <div className="p-3 bg-amber-50 text-amber-600 rounded-lg">
            <Server className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">Gemini AI Model</p>
            <p className="text-xl font-semibold text-slate-900">3.6 Flash</p>
          </div>
        </div>
      </div>

      {/* Interactive Tabs / Panels */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Business Intelligence Search */}
        <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 mb-4">
              <Search className="w-5 h-5 text-indigo-600" />
              <h2 className="text-lg font-semibold text-slate-900">Semantic Business Intelligence Search</h2>
            </div>
            <form onSubmit={handleSearch} className="space-y-4">
              <div>
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search businesses by product, location, BEE level, or service..."
                  className="w-full px-4 py-2.5 border border-slate-300 rounded-lg text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full bg-slate-900 text-slate-100 py-2.5 px-4 rounded-lg font-medium hover:bg-slate-800 transition-colors disabled:opacity-50"
              >
                {loading ? 'Searching Gateway...' : 'Query Business Network'}
              </button>
            </form>

            {/* Results */}
            {searchResults.length > 0 && (
              <div className="mt-6 space-y-3">
                <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Match Results ({searchResults.length})</h3>
                <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                  {searchResults.map((res, idx) => (
                    <div key={idx} className="p-3 bg-slate-50 border border-slate-200 rounded-lg text-sm space-y-1">
                      <div className="flex justify-between items-center">
                        <span className="font-semibold text-slate-900">{res.fileName}</span>
                        <span className="text-xs font-medium bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded">
                          {res.relevance}% Match
                        </span>
                      </div>
                      <p className="text-slate-600 text-xs">{res.snippet}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* AI RAG Q&A Engine */}
        <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 mb-4">
              <Bot className="w-5 h-5 text-emerald-600" />
              <h2 className="text-lg font-semibold text-slate-900">SMME AI Advisor Q&A Engine</h2>
            </div>
            <form onSubmit={handleAskQuestion} className="space-y-4">
              <div>
                <input
                  type="text"
                  value={qaBusinessId}
                  onChange={(e) => setQaBusinessId(e.target.value)}
                  placeholder="Business ID to test against..."
                  className="w-full px-4 py-2.5 border border-slate-300 rounded-lg text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500 mb-2"
                />
                <input
                  type="text"
                  value={qaQuestion}
                  onChange={(e) => setQaQuestion(e.target.value)}
                  placeholder="Ask a compliance, grant, or SARS tax question..."
                  className="w-full px-4 py-2.5 border border-slate-300 rounded-lg text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
              <button
                type="submit"
                disabled={loading || !qaBusinessId.trim()}
                className="w-full bg-emerald-600 text-white py-2.5 px-4 rounded-lg font-medium hover:bg-emerald-700 transition-colors disabled:opacity-50"
              >
                {loading ? 'Consulting Gemini Advisor...' : 'Ask AI Advisor'}
              </button>
            </form>

            {qaResponse && (
              <div className="mt-6 p-4 bg-emerald-50/60 border border-emerald-200 rounded-lg text-sm space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-emerald-900">AI Advisor Output</span>
                  <span className="text-xs bg-emerald-200 text-emerald-800 px-2 py-0.5 rounded font-medium">
                    {Math.round(qaResponse.confidence * 100)}% Confidence
                  </span>
                </div>
                <p className="text-slate-700 leading-relaxed">{qaResponse.answer}</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Indexing Control Section */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-slate-900 mb-4">Index New Business Document</h2>
        {statusMessage && (
          <div className="mb-4 p-3 bg-blue-50 border border-blue-200 text-blue-800 text-sm rounded-lg">
            {statusMessage}
          </div>
        )}
        <form onSubmit={handleIndexFile} className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <input
            type="text"
            placeholder="Document Name (e.g., SARS_Compliance_Guide.txt)"
            value={newFileName}
            onChange={(e) => setNewFileName(e.target.value)}
            className="px-4 py-2 border border-slate-300 rounded-lg text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
          <select
            value={newFileType}
            onChange={(e) => setNewFileType(e.target.value)}
            className="px-4 py-2 border border-slate-300 rounded-lg text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
          >
            <option value="business_profile">Business Profile</option>
            <option value="compliance_doc">Compliance Doc</option>
            <option value="supplier_catalog">Supplier Catalog</option>
            <option value="funding_program">Funding Program</option>
          </select>
          <button
            type="submit"
            disabled={loading}
            className="bg-slate-900 text-slate-100 px-4 py-2 rounded-lg text-sm font-medium hover:bg-slate-800 transition-colors"
          >
            Index into Gateway
          </button>
          <textarea
            placeholder="Enter plain text document content to index..."
            value={newFileContent}
            onChange={(e) => setNewFileContent(e.target.value)}
            rows={3}
            className="md:col-span-3 px-4 py-2 border border-slate-300 rounded-lg text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
        </form>
      </div>
    </div>
  );
};
