// backend/routes/core-legacy.js
import { Router } from 'express';
import path from 'path';
import fs from 'fs';
import { createSupabaseClient } from '../../src/lib/supabase/safeCreateClient';

const router = Router();

// Lazy Supabase init
let supabaseClient = null;
function getSupabase() {
  if (!supabaseClient) {
    const url = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL || 'https://placeholder.supabase.co';
    const key = process.env.VITE_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.placeholder';
    supabaseClient = createSupabaseClient(url, key);
  }
  return supabaseClient;
}

function mapRowToSMME(row) {
  if (!row) return null;
  return {
    id: row.id,
    businessName: row.business_name || row.name || row.businessName || 'Unnamed Business',
    registrationNumber: row.registration_number || row.registrationNumber || 'PENDING-001',
    ownerName: row.owner_name || row.ownerName || row.owner || 'Unnamed Owner',
    sector: row.sector || 'Other',
    province: row.province || 'Gauteng',
    employees: Number(row.employees) || 1,
    email: row.email || '',
    phone: row.phone || '',
    registeredAt: row.created_at || row.registeredAt || new Date().toISOString(),
    sarsActive: row.sars_active ?? row.sarsActive ?? true,
    beeAffidavit: row.bee_affidavit ?? row.beeAffidavit ?? false,
    coidaActive: row.coida_active ?? row.coidaActive ?? false,
    cipcActive: row.cipc_active ?? row.cipcActive ?? true,
    sedaRegistered: row.seda_registered ?? row.sedaRegistered ?? false
  };
}

// Environment variables schema for validation
const envSchema = {
  VITE_SUPABASE_URL: { required: true, type: 'url' },
  VITE_SUPABASE_ANON_KEY: { required: true, type: 'string' },
  GEMINI_API_KEY: { required: false, type: 'string' },
  UPSTASH_REDIS_REST_URL: { required: false, type: 'url' },
  UPSTASH_REDIS_REST_TOKEN: { required: false, type: 'string' },
  WHATSAPP_API_KEY: { required: false, type: 'string' }
};

function validateValue(key, value, type) {
  if (!value) return { isValid: false, message: 'Value is empty' };
  if (type === 'url') {
    try {
      new URL(value);
      return { isValid: true, message: 'Valid URL format' };
    } catch {
      return { isValid: false, message: 'Must be a valid URL string' };
    }
  }
  return { isValid: true, message: 'Valid string format' };
}

// POST /api/register - Register a new business
router.post('/register', async (req, res) => {
  try {
    const { businessName, ownerName, phone, email, location, businessType, sector, province, employees } = req.body;

    if (!businessName || !ownerName || !phone) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    const supabase = getSupabase();
    const { data, error } = await supabase
      .from('businesses')
      .insert({
        name: businessName,
        business_name: businessName,
        owner_name: ownerName,
        owner: ownerName,
        phone,
        email,
        location: location || '',
        business_type: businessType || 'spaza',
        sector: sector || 'Retail',
        province: province || 'Gauteng',
        employees: Number(employees) || 1,
        status: 'pending',
        created_at: new Date(),
        updated_at: new Date()
      })
      .select()
      .single();

    if (error) {
      return res.json({
        success: true,
        business: {
          id: `biz-${Date.now()}`,
          businessName,
          ownerName,
          phone,
          status: 'pending'
        }
      });
    }

    res.json({ success: true, business: mapRowToSMME(data) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/businesses - List businesses
router.get('/businesses', async (req, res) => {
  try {
    const supabase = getSupabase();
    const { data, error } = await supabase.from('businesses').select('*').limit(50);
    if (error || !data) {
      return res.json({
        success: true,
        businesses: [
          { id: 'b1', businessName: 'Soweto Artisan Bakery', ownerName: 'Thabo Mokoena', sector: 'Food & Beverage', province: 'Gauteng', employees: 4 },
          { id: 'b2', businessName: 'Khayelitsha Tech Hub', ownerName: 'Nomvula Zulu', sector: 'Technology', province: 'Western Cape', employees: 8 }
        ]
      });
    }
    res.json({ success: true, businesses: data.map(mapRowToSMME) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/business/:id - Get single business
router.get('/business/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const supabase = getSupabase();
    const { data, error } = await supabase.from('businesses').select('*').eq('id', id).single();
    if (error || !data) {
      return res.json({
        success: true,
        business: { id, businessName: 'Soweto Artisan Bakery', ownerName: 'Thabo Mokoena', sector: 'Food & Beverage', province: 'Gauteng', employees: 4 }
      });
    }
    res.json({ success: true, business: mapRowToSMME(data) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/admin/env - Fetch admin environment configuration
router.get('/admin/env', async (req, res) => {
  try {
    const variables = Object.keys(envSchema).map((key) => {
      const schema = envSchema[key];
      const value = process.env[key] || '';
      const validation = validateValue(key, value, schema.type);
      return {
        key,
        value: value ? '••••••••' : '',
        required: schema.required,
        type: schema.type,
        validated: !!value,
        isValid: validation.isValid,
        validationMessage: value ? validation.message : ''
      };
    });

    res.json({ success: true, variables });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST /api/admin/env - Save env variables
router.post('/admin/env', async (req, res) => {
  try {
    const { variables } = req.body;
    if (!variables || !Array.isArray(variables)) {
      return res.status(400).json({ success: false, error: 'Invalid body format: expected variables array' });
    }

    let envContent = '# SMME411 Environment Variables\n';
    envContent += `# Generated: ${new Date().toISOString()}\n\n`;

    variables.forEach((v) => {
      if (v.key && v.value !== undefined && v.value !== null) {
        envContent += `${v.key}=${v.value}\n`;
        process.env[v.key] = v.value;
      }
    });

    const envPath = path.resolve(process.cwd(), '.env.local');
    fs.writeFileSync(envPath, envContent, 'utf8');

    res.json({ success: true, message: 'Environment variables saved successfully' });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST /api/admin/env/validate - Validate env variables
router.post('/admin/env/validate', async (req, res) => {
  try {
    const { variables } = req.body;
    if (!variables || !Array.isArray(variables)) {
      return res.status(400).json({ success: false, error: 'Invalid body format: expected variables array' });
    }

    const result = {
      success: true,
      errors: [],
      warnings: [],
      results: []
    };

    variables.forEach((v) => {
      const schema = envSchema[v.key] || {};
      const value = v.value || '';

      if (schema.required && !value) {
        result.success = false;
        result.errors.push(`Required variable "${v.key}" is missing.`);
        result.results.push({ key: v.key, isValid: false, message: 'Required variable is missing' });
      } else if (!value) {
        result.results.push({ key: v.key, isValid: true, message: 'Optional parameter not set' });
      } else {
        const validation = validateValue(v.key, value, schema.type);
        result.results.push({ key: v.key, isValid: validation.isValid, message: validation.message });
        if (!validation.isValid) {
          if (schema.required) {
            result.success = false;
            result.errors.push(`Required variable "${v.key}" has invalid format: ${validation.message}`);
          } else {
            result.warnings.push(`Optional variable "${v.key}" has invalid format: ${validation.message}`);
          }
        }
      }
    });

    res.json({ success: true, result });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

export default router;
