-- supabase/migrations/460_gemini_file_search_store_refs.sql
--
-- GeminiFileSearchService was refined to use the real Gemini File Search
-- Tool (ai.fileSearchStores) for semantic retrieval instead of asking a
-- chat model to invent JSON search results. Each gemini_indexed_files row
-- now needs to carry the matching real Google resource names so deleteFile
-- can clean up the live FileSearchStore document, not just our own row.

ALTER TABLE gemini_indexed_files
  ADD COLUMN IF NOT EXISTS file_search_store_name TEXT,
  ADD COLUMN IF NOT EXISTS file_search_document_name TEXT;

CREATE INDEX IF NOT EXISTS idx_gemini_files_document_name
  ON gemini_indexed_files(file_search_document_name)
  WHERE file_search_document_name IS NOT NULL;
