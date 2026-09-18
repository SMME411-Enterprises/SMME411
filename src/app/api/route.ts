// src/app/api/route.ts
import { apiGateway } from '@/lib/api-gateway';

export async function GET(request: Request) {
  const stats = await apiGateway.getFileStats();
  return new Response(JSON.stringify({ status: 'ok', stats }), {
    headers: { 'Content-Type': 'application/json' }
  });
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    if (body.action === 'search') {
      const results = await apiGateway.searchBusinesses(body.query || '');
      return new Response(JSON.stringify({ success: true, results }), {
        headers: { 'Content-Type': 'application/json' }
      });
    }
    if (body.action === 'qa') {
      const qaRes = await apiGateway.askBusinessQuestion(body.businessId || '', body.question || '');
      return new Response(JSON.stringify({ success: true, answer: qaRes }), {
        headers: { 'Content-Type': 'application/json' }
      });
    }
    return new Response(JSON.stringify({ success: false, message: 'Invalid gateway action' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' }
    });
  } catch (err: any) {
    return new Response(JSON.stringify({ success: false, error: err.message }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
}
