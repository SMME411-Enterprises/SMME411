import { createClient } from 'jsr:@supabase/supabase-js@2'

Deno.serve(async (req) => {
  const start = Date.now()
  let dbStatus = 'healthy'
  let dbResponseTimeMs = 0

  try {
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? ''
    )

    const dbStart = Date.now()
    // Perform simple query to probe connection
    const { error } = await supabase.from('businesses').select('id').limit(1)
    dbResponseTimeMs = Date.now() - dbStart

    if (error) {
      dbStatus = 'degraded'
      console.error('Health check DB probe warning:', error.message)
    }
  } catch (err: any) {
    dbStatus = 'service_unavailable'
    console.error('Health check database query explosion:', err)
  }

  const appResponseTimeMs = Date.now() - start

  const payload = {
    status: dbStatus === 'healthy' ? 'OK' : 'DEGRADED',
    timestamp: new Date().toISOString(),
    services: {
      database: {
        status: dbStatus,
        latency_ms: dbResponseTimeMs
      }
    },
    total_latency_ms: appResponseTimeMs
  }

  return new Response(JSON.stringify(payload), {
    status: dbStatus === 'healthy' ? 200 : 500,
    headers: {
      'Content-Type': 'application/json',
      'X-Response-Time-Ms': appResponseTimeMs.toString()
    }
  })
})
