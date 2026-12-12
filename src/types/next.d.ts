// src/types/next.d.ts
declare module 'next/server' {
  export class NextRequest {
    headers: Headers;
    cookies: any;
    nextUrl: URL;
  }
  export class NextResponse {
    constructor(body?: any, init?: any);
    static next(): NextResponse;
    headers: Headers;
    cookies: any;
  }
}
