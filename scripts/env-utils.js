// scripts/env-utils.js
import { readFileSync, writeFileSync } from 'fs';
import { resolve } from 'path';
import crypto from 'crypto';

/**
 * Environment Utilities for SMME411
 * Provides helper functions for managing environment variables
 */

const ENV_SCHEMA_KEYS = [
  'SUPABASE_URL',
  'SUPABASE_ANON_KEY',
  'SUPABASE_SERVICE_ROLE_KEY',
  'WHATSAPP_TOKEN',
  'WHATSAPP_PHONE_ID',
  'GEMINI_API_KEY',
  'OZOW_API_KEY',
  'OZOW_SECRET',
  'SENDGRID_API_KEY',
  'DOCUSIGN_INTEGRATION_KEY',
  'DOCUSIGN_USER_ID',
  'DOCUSIGN_ACCOUNT_ID',
  'DOCUSIGN_PRIVATE_KEY',
  'INTERNAL_SIGNING_KEY',
  'AFRICASTALKING_API_KEY',
  'AFRICASTALKING_USERNAME',
  'MAKE_WEBHOOK_SECRET',
  'DATABASE_URL',
  'NODE_ENV',
  'PORT'
];

export const EnvUtils = {
    /**
     * Load environment variables from .env.local
     */
    loadEnv() {
        try {
            const envPath = resolve(process.cwd(), '.env.local');
            const content = readFileSync(envPath, 'utf8');
            const env = {};
            
            content.split('\n').forEach(line => {
                const trimmed = line.trim();
                if (trimmed && !trimmed.startsWith('#')) {
                    const [key, ...valueParts] = trimmed.split('=');
                    if (key) {
                        env[key.trim()] = valueParts.join('=').trim();
                    }
                }
            });
            
            return env;
        } catch (error) {
            return {};
        }
    },

    /**
     * Save environment variables to .env.local
     */
    saveEnv(env) {
        try {
            const envPath = resolve(process.cwd(), '.env.local');
            let content = '# SMME411 Environment Variables\n# Generated: ' + new Date().toISOString() + '\n\n';
            
            for (const [key, value] of Object.entries(env)) {
                content += `${key}=${value}\n`;
            }
            
            writeFileSync(envPath, content, 'utf8');
            console.log('✅ Environment variables saved to .env.local');
            return true;
        } catch (error) {
            console.error('Failed to save .env.local:', error.message);
            return false;
        }
    },

    /**
     * Generate secure random keys
     */
    generateKeys() {
        return {
            INTERNAL_SIGNING_KEY: crypto.randomBytes(32).toString('base64'),
            JWT_SECRET: crypto.randomBytes(64).toString('hex'),
            ENCRYPTION_KEY: crypto.randomBytes(32).toString('hex'),
            API_KEY: crypto.randomBytes(16).toString('base64')
        };
    },

    /**
     * Mask sensitive values for display
     */
    maskValue(value, showChars = 4) {
        if (!value) return '***';
        if (value.length <= showChars * 2) return '***';
        const start = value.substring(0, showChars);
        const end = value.substring(value.length - showChars);
        return `${start}...${end}`;
    },

    /**
     * Check if environment is in production
     */
    isProduction() {
        return process.env.NODE_ENV === 'production';
    },

    /**
     * Check if environment is development
     */
    isDevelopment() {
        return process.env.NODE_ENV === 'development';
    },

    /**
     * Get environment summary
     */
    getSummary() {
        const env = this.loadEnv();
        const required = [
            'SUPABASE_URL',
            'SUPABASE_ANON_KEY',
            'SUPABASE_SERVICE_ROLE_KEY',
            'WHATSAPP_TOKEN',
            'WHATSAPP_PHONE_ID',
            'GEMINI_API_KEY'
        ];
        
        const summary = {
            total: Object.keys(env).length,
            required: {
                configured: 0,
                total: required.length,
                missing: []
            },
            optional: {
                configured: 0,
                total: ENV_SCHEMA_KEYS.length - required.length,
                missing: []
            },
            keys: Object.keys(env).map(key => ({
                key,
                value: this.maskValue(env[key]),
                isRequired: required.includes(key)
            }))
        };
        
        required.forEach(key => {
            if (env[key]) {
                summary.required.configured++;
            } else {
                summary.required.missing.push(key);
            }
        });
        
        ENV_SCHEMA_KEYS.forEach(key => {
            if (!required.includes(key) && !env[key]) {
                summary.optional.missing.push(key);
            }
        });
        
        summary.optional.configured = summary.total - summary.required.total - summary.optional.missing.length;
        if (summary.optional.configured < 0) summary.optional.configured = 0;
        
        return summary;
    },

    /**
     * Generate a secure .env.local file with defaults
     */
    generateSecureEnv() {
        const keys = this.generateKeys();
        const env = {
            NODE_ENV: 'development',
            PORT: '3000',
            ...keys
        };
        this.saveEnv(env);
        return env;
    }
};

// Run if called directly
if (import.meta.url === `file://${process.argv[1]}`) {
    console.log('SMME411 Environment Utilities');
    console.log('============================\n');
    
    console.log('📊 Environment Summary:');
    const summary = EnvUtils.getSummary();
    console.log(`  Total variables: ${summary.total}`);
    console.log(`  Required configured: ${summary.required.configured}/${summary.required.total}`);
    console.log(`  Optional configured: ${summary.optional.configured}/${summary.optional.total}`);
    
    if (summary.required.missing.length > 0) {
        console.log('\n⚠️ Missing required variables:');
        summary.required.missing.forEach(key => console.log(`  - ${key}`));
    }
    
    console.log('\n🔑 Available keys:');
    summary.keys.forEach(({ key, value, isRequired }) => {
        const icon = isRequired ? '🔴' : '🟢';
        console.log(`  ${icon} ${key}: ${value}`);
    });
    
    if (!summary.required.missing.length) {
        console.log('\n✅ All required variables are configured!');
    }
}
