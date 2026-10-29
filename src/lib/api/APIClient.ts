import { supabase } from '../db/supabase';

export class APIError extends Error {
  constructor(public status: number, message: string) {
    super(message);
    this.name = 'APIError';
  }
}

// APIError's .message is the raw response body text (request() never
// parses error bodies) -- usually a JSON string like
// {"success":false,"message":"..."} or {"error":"..."}. Pulls the real
// human-readable message back out for display, falling back to the raw
// text (or a caller-supplied default) if it isn't JSON or has neither key.
export function parseApiErrorMessage(err: unknown, fallback = 'Something went wrong. Please try again.'): string {
  if (!(err instanceof APIError)) return fallback;
  try {
    const parsed = JSON.parse(err.message);
    return parsed?.message || parsed?.error || err.message || fallback;
  } catch {
    return err.message || fallback;
  }
}

// The offline/local mock Supabase client (used when no real project is
// configured) has no getSession() -- guard for that instead of throwing.
async function getSupabaseAccessToken(): Promise<string> {
  try {
    if (typeof supabase?.auth?.getSession !== 'function') return '';
    const { data } = await supabase.auth.getSession();
    return data?.session?.access_token || '';
  } catch {
    return '';
  }
}

class APIClient {
  private baseUrl: string;
  private queue: Array<{ endpoint: string; options: RequestInit; resolve: Function; reject: Function }> = [];
  private ecoMode: boolean = true;
  private cacheTTL: number = 5 * 60 * 1000; // 5 minutes cache default
  
  constructor() {
    let url = '/api';
    // In browser/client environment, always default to relative path to route through current container portal securely
    if (typeof window !== 'undefined') {
      url = '/api';
      
      // Load Eco Mode preference
      try {
        const storedEco = localStorage.getItem('eco_mode_enabled');
        if (storedEco !== null) {
          this.ecoMode = storedEco === 'true';
        }
      } catch (e) {
        // Ignore
      }

      // Load existing queue from localStorage
      try {
        const stored = localStorage.getItem('offline_queue');
        if (stored) {
          const items = JSON.parse(stored);
          for (const item of items) {
            this.queue.push({ 
              endpoint: item.endpoint, 
              options: item.options, 
              resolve: () => {}, 
              reject: () => {} 
            });
          }
        }
      } catch (e) {
        console.warn('Failed to load offline queue:', e);
      }

      // Add online listener to automatically process queue
      window.addEventListener('online', () => {
        this.processQueue();
      });
    } else if (typeof process !== 'undefined' && process.env) {
      url = process.env.API_URL || process.env.VITE_API_URL || url;
    }
    this.baseUrl = url;
  }

  setEcoMode(enabled: boolean) {
    this.ecoMode = enabled;
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem('eco_mode_enabled', String(enabled));
      } catch (e) {
        // Ignore
      }
    }
    console.log(`🍃 Eco-Mode ${enabled ? 'Enabled' : 'Disabled'}`);
  }

  getEcoMode(): boolean {
    return this.ecoMode;
  }

  private getCacheItem<T>(key: string): T | null {
    if (typeof window === 'undefined') return null;
    try {
      const stored = localStorage.getItem(`cache_${key}`);
      if (!stored) return null;
      const { data, expiry } = JSON.parse(stored);
      if (Date.now() > expiry) {
        localStorage.removeItem(`cache_${key}`);
        return null;
      }
      return data as T;
    } catch (e) {
      return null;
    }
  }

  private setCacheItem(key: string, data: any) {
    if (typeof window === 'undefined') return;
    try {
      const cachedPayload = {
        data,
        expiry: Date.now() + this.cacheTTL
      };
      localStorage.setItem(`cache_${key}`, JSON.stringify(cachedPayload));
    } catch (e) {
      // Ignore
    }
  }

  clearCache() {
    if (typeof window === 'undefined') return;
    try {
      Object.keys(localStorage).forEach(key => {
        if (key.startsWith('cache_')) {
          localStorage.removeItem(key);
        }
      });
    } catch (e) {
      // Ignore
    }
  }

  private async processQueue() {
    if (this.queue.length === 0) return;
    console.log(`🔌 Online! Processing ${this.queue.length} queued offline requests...`);
    const activeQueue = [...this.queue];
    this.queue = [];
    localStorage.removeItem('offline_queue');

    for (const item of activeQueue) {
      try {
        const result = await this.request(item.endpoint, item.options);
        item.resolve(result);
      } catch (e) {
        item.reject(e);
      }
    }
  }
  
  private csrfToken: string = '';

  private getCsrfTokenFromCookie(): string {
    if (typeof document === 'undefined') return '';
    const match = document.cookie.match(/(?:^|;\s*)XSRF-TOKEN=([^;]+)/);
    return match ? decodeURIComponent(match[1]) : '';
  }

  async fetchCsrfToken(): Promise<string> {
    const cookieToken = this.getCsrfTokenFromCookie();
    if (cookieToken) {
      this.csrfToken = cookieToken;
      return cookieToken;
    }
    try {
      const res = await fetch(`${this.baseUrl}/csrf-token`, { method: 'GET', credentials: 'same-origin' });
      if (res.ok) {
        const json = await res.json();
        if (json?.csrfToken) {
          this.csrfToken = json.csrfToken;
          return json.csrfToken;
        }
      }
    } catch (e) {
      // Ignore if offline
    }
    return this.csrfToken;
  }

  async request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      return new Promise((resolve, reject) => {
        this.queue.push({ endpoint, options, resolve, reject });
        
        // Save serializable queue items to localStorage
        try {
          const serializable = this.queue.map(q => ({ endpoint: q.endpoint, options: q.options }));
          localStorage.setItem('offline_queue', JSON.stringify(serializable));
        } catch (e) {
          // Ignore
        }
        
        console.log('🔌 Request queued offline:', endpoint);
      });
    }

    const isMutating = ['POST', 'PUT', 'DELETE', 'PATCH'].includes((options.method || 'GET').toUpperCase());
    const token = typeof window !== 'undefined' ? await getSupabaseAccessToken() : '';

    // Obtain CSRF token for mutating state changes
    let activeCsrf = this.csrfToken || this.getCsrfTokenFromCookie();
    if (isMutating && !activeCsrf && typeof window !== 'undefined') {
      activeCsrf = await this.fetchCsrfToken();
    }

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...((options.headers as Record<string, string>) || {})
    };

    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    if (activeCsrf && isMutating) {
      headers['x-csrf-token'] = activeCsrf;
      headers['X-XSRF-TOKEN'] = activeCsrf;
    }

    const response = await fetch(`${this.baseUrl}${endpoint}`, {
      ...options,
      credentials: 'same-origin',
      headers
    });
    
    if (!response.ok) {
      // Auto-refresh CSRF token and retry once if CSRF validation failed
      if (response.status === 403 && isMutating) {
        const errorText = await response.text();
        if (errorText.includes('EBADCSRFTOKEN') || errorText.includes('CSRF')) {
          const freshToken = await this.fetchCsrfToken();
          if (freshToken) {
            headers['x-csrf-token'] = freshToken;
            headers['X-XSRF-TOKEN'] = freshToken;
            const retryRes = await fetch(`${this.baseUrl}${endpoint}`, {
              ...options,
              credentials: 'same-origin',
              headers
            });
            if (retryRes.ok) {
              return retryRes.json() as Promise<T>;
            }
          }
        }
        throw new APIError(response.status, errorText);
      }
      throw new APIError(response.status, await response.text());
    }
    
    return response.json() as Promise<T>;
  }
  
  get<T>(endpoint: string): Promise<T> {
    if (this.ecoMode) {
      const cached = this.getCacheItem<T>(endpoint);
      if (cached !== null) {
        console.log(`🍃 Eco-Mode: Serving cached data for ${endpoint}`);
        return Promise.resolve(cached);
      }
    }

    return this.request<T>(endpoint, { method: 'GET' }).then(data => {
      if (this.ecoMode) {
        this.setCacheItem(endpoint, data);
      }
      return data;
    });
  }
  
  post<T>(endpoint: string, data: any, signal?: AbortSignal): Promise<T> {
    return this.request<T>(endpoint, { method: 'POST', body: JSON.stringify(data), signal });
  }
  
  put<T>(endpoint: string, data: any): Promise<T> {
    return this.request<T>(endpoint, { method: 'PUT', body: JSON.stringify(data) });
  }
  
  delete<T>(endpoint: string): Promise<T> {
    return this.request<T>(endpoint, { method: 'DELETE' });
  }
}

export const api = new APIClient();
