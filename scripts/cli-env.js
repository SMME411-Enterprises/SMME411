#!/usr/bin/env node
// scripts/cli-env.js
import { resolve } from 'path';

const args = process.argv.slice(2);
const command = args[0] || 'help';

const commands = {
    check: async () => {
        console.log('🔍 Checking environment variables...');
        await import('./validate-env.js');
    },
    
    generate: async () => {
        console.log('📝 Generating .env.example...');
        await import('./generate-env-example.js');
    },
    
    summary: async () => {
        console.log('📊 Environment summary...');
        await import('./env-utils.js');
    },
    
    secure: async () => {
        console.log('🔐 Generating secure environment...');
        const { EnvUtils } = await import('./env-utils.js');
        EnvUtils.generateSecureEnv();
    },
    
    help: () => {
        console.log(`
SMME411 Environment CLI Tool
============================

Commands:
  check     Validate environment variables
  generate  Generate .env.example file
  summary   Show environment summary
  secure    Generate secure environment with random keys
  help      Show this help message

Examples:
  npm run env:check
  npm run env:secure
  node scripts/cli-env.js check
  node scripts/cli-env.js generate
        `);
    }
};

if (commands[command]) {
    commands[command]();
} else {
    console.error(`❌ Unknown command: ${command}`);
    commands.help();
}
