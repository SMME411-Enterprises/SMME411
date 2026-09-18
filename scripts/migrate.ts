import { createClient } from '@supabase/supabase-js';
import * as fs from 'fs';
import * as path from 'path';

const supabase = createClient(
  process.env.SUPABASE_URL || 'https://fake-supabase-project.supabase.co',
  process.env.SUPABASE_SERVICE_ROLE_KEY || 'fake-service-role-key-data'
);

const migrationsDir = path.resolve(process.cwd(), 'supabase', 'migrations');

function listMigrations(): string[] {
  return fs
    .readdirSync(migrationsDir)
    .filter((name) => name.endsWith('.sql'))
    .sort();
}

async function runMigrations() {
  const migrations = listMigrations();
  console.log(`📦 Running ${migrations.length} database migrations...`);

  for (const migration of migrations) {
    console.log(`  Running: ${migration}`);

    let sql = '';
    try {
      const glob = globalThis as any;
      if (typeof glob.Bun !== 'undefined') {
        sql = await glob.Bun.file(`supabase/migrations/${migration}`).text();
      } else {
        const filePath = path.join(migrationsDir, migration);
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
