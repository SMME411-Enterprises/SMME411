import { createClient } from '@supabase/supabase-js';
import * as fs from 'fs';
import * as path from 'path';

const supabase = createClient(
  process.env.SUPABASE_URL || 'https://fake-supabase-project.supabase.co', 
  process.env.SUPABASE_SERVICE_ROLE_KEY || 'fake-service-role-key-data'
);

const migrations = [
  '001_initial_schema.sql',
  '002_auth.sql',
  '003_business_dna.sql',
  '004_tenant_isolation.sql',
  '005_impact_warehouse.sql',
  '006_certifications.sql',
  '007_auth_profiles.sql'
];

async function runMigrations() {
  console.log('📦 Running database migrations...');
  
  for (const migration of migrations) {
    console.log(`  Running: ${migration}`);
    
    let sql = '';
    try {
      const glob = globalThis as any;
      if (typeof glob.Bun !== 'undefined') {
        sql = await glob.Bun.file(`supabase/migrations/${migration}`).text();
      } else {
        const filePath = path.resolve(process.cwd(), 'supabase', 'migrations', migration);
        sql = fs.readFileSync(filePath, 'utf8');
      }
    } catch (err: any) {
      console.error(`❌ Failed loading migration file local content: ${migration}`, err.message);
      process.exit(1);
    }
    
    const { error } = await supabase.rpc('exec_sql', { sql });
    
    if (error) {
      console.error(`❌ Failed: ${migration}`);
      console.error(error);
      process.exit(1);
    }
    
    console.log(`  ✅ Completed: ${migration}`);
  }
  
  console.log('✅ All migrations completed successfully');
}

runMigrations();
