import { createClient } from 'jsr:@supabase/supabase-js@2'

Deno.serve(async (req) => {
  const signature = req.headers.get('x-make-signature')
  const body = await req.text()
  
  // Verify signature
  const secret = Deno.env.get('MAKE_WEBHOOK_SECRET');
  if (!secret) {
    return new Response(JSON.stringify({ error: 'Config missing' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }

  const encoder = new TextEncoder()
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['verify']
  )

  const sigBuf = new Uint8Array(
    signature?.match(/.{1,2}/g)?.map((byte) => parseInt(byte, 16)) || []
  )

  const isValid = await crypto.subtle.verify(
    'HMAC',
    key,
    sigBuf,
    encoder.encode(body)
  )

  if (!isValid) {
    return new Response(JSON.stringify({ error: 'Unauthorized' }), {
      status: 401,
      headers: { 'Content-Type': 'application/json' }
    });
  }

  // Initialize Supabase Client
  const supabase = createClient(
    Deno.env.get('SUPABASE_URL') ?? '',
    Deno.env.get('SUPABASE_ANON_KEY') ?? ''
  )

  const payload = JSON.parse(body)
  
  // Queue webhook callback in internal logs / transactions
  const { error } = await supabase
    .from('webhook_payloads')
    .insert([{ payload, source: 'make_com', processed: false }])

  if (error) {
    return new Response(JSON.stringify({ success: false, error: error.message }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' }
    });
  }

  return new Response(JSON.stringify({ success: true, message: 'Webhook registered' }), {
    headers: { 'Content-Type': 'application/json' }
  })
})
