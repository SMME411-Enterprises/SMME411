import { supabase } from './db/supabase';
import { stakeholderStore } from './stakeholder-management';

export type SystemOperatingMode = 'production' | 'maintenance' | 'emergency_lock' | 'training_sandbox';

export interface SystemGovernanceConfig {
  systemMode: SystemOperatingMode;
  systemName: string;
  systemVersion: string;
  maintenanceMessage: string;

  // Financial & Trading Rules
  platformCommissionRatePct: number;
  microLoanInterestRatePct: number;
  minimumTrustScoreForGrants: number;
  minimumTrustScoreForMicroLoans: number;
  maxWholesaleCreditZar: number;

  // Operations & Field Controls
  maxOfflineQueueBatchSize: number;
  agentGeofenceRadiusMeters: number;
  nfcAuditEnforcement: boolean;
  bulkQrContinuousScanning: boolean;

  // Verification & Compliance Toggles
  autoKycVerificationEnabled: boolean;
  autoKycThresholdScore: number;
  cipcSarsLiveGatewayEnabled: boolean;
  popiaEncryptionLevel: 'standard' | 'high' | 'military_grade';
  requireBEEVerificationForFunding: boolean;

  // Communications & Integrations
  smsGatewayEnabled: boolean;
  whatsAppBotAutoResponder: boolean;
  emailAlertsToStakeholders: boolean;
  funderAutoMatchingWebhooks: boolean;

  // Module-Level Feature Flags
  featureFlags: {
    pointOfSaleLedger: boolean;
    collectiveWholesalePooling: boolean;
    investorPitchCohortHub: boolean;
    municipalityPermitsOS: boolean;
    fieldAgentPttComms: boolean;
    digitalCertificatesLocker: boolean;
    kazangVasTerminals: boolean;
    aiBusinessCoach: boolean;
  };

  lastUpdatedBy: string;
  lastUpdatedAt: string;
}

export const DEFAULT_CONFIG: SystemGovernanceConfig = {
  systemMode: 'production',
  systemName: 'SMME411 National Operating System & Trust Stack',
  systemVersion: 'v4.2.0-Enterprise',
  maintenanceMessage: 'System undergoing scheduled optimization. Trading operations resume shortly.',

  platformCommissionRatePct: 0.0, // R0 platform cost
  microLoanInterestRatePct: 4.5,
  minimumTrustScoreForGrants: 750,
  minimumTrustScoreForMicroLoans: 650,
  maxWholesaleCreditZar: 50000,

  maxOfflineQueueBatchSize: 50,
  agentGeofenceRadiusMeters: 500,
  nfcAuditEnforcement: true,
  bulkQrContinuousScanning: true,

  autoKycVerificationEnabled: true,
  autoKycThresholdScore: 780,
  cipcSarsLiveGatewayEnabled: true,
  popiaEncryptionLevel: 'military_grade',
  requireBEEVerificationForFunding: true,

  smsGatewayEnabled: true,
  whatsAppBotAutoResponder: true,
  emailAlertsToStakeholders: true,
  funderAutoMatchingWebhooks: true,

  featureFlags: {
    pointOfSaleLedger: true,
    collectiveWholesalePooling: true,
    investorPitchCohortHub: true,
    municipalityPermitsOS: true,
    fieldAgentPttComms: true,
    digitalCertificatesLocker: true,
    kazangVasTerminals: true,
    aiBusinessCoach: true
  },

  lastUpdatedBy: 'Thokozani Nkwanyana (Executive Owner)',
  lastUpdatedAt: new Date().toISOString()
};

// Row shape in public.governance_system_config
// (supabase/migrations/484_create_governance_tables.sql) -> SystemGovernanceConfig
function rowToConfig(row: any): SystemGovernanceConfig {
  return {
    systemMode: row.system_mode,
    systemName: row.system_name,
    systemVersion: row.system_version,
    maintenanceMessage: row.maintenance_message,
    platformCommissionRatePct: row.platform_commission_rate_pct,
    microLoanInterestRatePct: row.micro_loan_interest_rate_pct,
    minimumTrustScoreForGrants: row.minimum_trust_score_for_grants,
    minimumTrustScoreForMicroLoans: row.minimum_trust_score_for_micro_loans,
    maxWholesaleCreditZar: row.max_wholesale_credit_zar,
    maxOfflineQueueBatchSize: row.max_offline_queue_batch_size,
    agentGeofenceRadiusMeters: row.agent_geofence_radius_meters,
    nfcAuditEnforcement: row.nfc_audit_enforcement,
    bulkQrContinuousScanning: row.bulk_qr_continuous_scanning,
    autoKycVerificationEnabled: row.auto_kyc_verification_enabled,
    autoKycThresholdScore: row.auto_kyc_threshold_score,
    cipcSarsLiveGatewayEnabled: row.cipc_sars_live_gateway_enabled,
    popiaEncryptionLevel: row.popia_encryption_level,
    requireBEEVerificationForFunding: row.require_bee_verification_for_funding,
    smsGatewayEnabled: row.sms_gateway_enabled,
    whatsAppBotAutoResponder: row.whatsapp_bot_auto_responder,
    emailAlertsToStakeholders: row.email_alerts_to_stakeholders,
    funderAutoMatchingWebhooks: row.funder_auto_matching_webhooks,
    featureFlags: { ...DEFAULT_CONFIG.featureFlags, ...(row.feature_flags || {}) },
    lastUpdatedBy: row.last_updated_by,
    lastUpdatedAt: row.updated_at
  };
}

function configToRow(config: SystemGovernanceConfig): Record<string, any> {
  return {
    system_mode: config.systemMode,
    system_name: config.systemName,
    system_version: config.systemVersion,
    maintenance_message: config.maintenanceMessage,
    platform_commission_rate_pct: config.platformCommissionRatePct,
    micro_loan_interest_rate_pct: config.microLoanInterestRatePct,
    minimum_trust_score_for_grants: config.minimumTrustScoreForGrants,
    minimum_trust_score_for_micro_loans: config.minimumTrustScoreForMicroLoans,
    max_wholesale_credit_zar: config.maxWholesaleCreditZar,
    max_offline_queue_batch_size: config.maxOfflineQueueBatchSize,
    agent_geofence_radius_meters: config.agentGeofenceRadiusMeters,
    nfc_audit_enforcement: config.nfcAuditEnforcement,
    bulk_qr_continuous_scanning: config.bulkQrContinuousScanning,
    auto_kyc_verification_enabled: config.autoKycVerificationEnabled,
    auto_kyc_threshold_score: config.autoKycThresholdScore,
    cipc_sars_live_gateway_enabled: config.cipcSarsLiveGatewayEnabled,
    popia_encryption_level: config.popiaEncryptionLevel,
    require_bee_verification_for_funding: config.requireBEEVerificationForFunding,
    sms_gateway_enabled: config.smsGatewayEnabled,
    whatsapp_bot_auto_responder: config.whatsAppBotAutoResponder,
    email_alerts_to_stakeholders: config.emailAlertsToStakeholders,
    funder_auto_matching_webhooks: config.funderAutoMatchingWebhooks,
    feature_flags: config.featureFlags
  };
}

// This whole module used to be pure localStorage (safeStorage) -- every
// updateConfig/toggleFeatureFlag/resetToDefaults call was per-browser
// only, with no real effect on any other session, user, or device
// (OwnerGovernanceHub.tsx disclosed exactly that). Now backed by the
// real, admin-RLS-protected governance_system_config singleton row.
// Every method is now async -- callers (OwnerGovernanceHub.tsx) already
// await them.
export const systemGovernanceStore = {
  getConfig: async (): Promise<SystemGovernanceConfig> => {
    const { data, error } = await supabase
      .from('governance_system_config')
      .select('*')
      .eq('id', 1)
      .maybeSingle();
    if (error || !data) {
      console.warn('[systemGovernanceStore] Failed to read config, using defaults', error);
      return DEFAULT_CONFIG;
    }
    return rowToConfig(data);
  },

  updateConfig: async (
    partial: Partial<SystemGovernanceConfig>,
    operator: string = 'Executive Owner'
  ): Promise<SystemGovernanceConfig> => {
    const current = await systemGovernanceStore.getConfig();
    const merged: SystemGovernanceConfig = {
      ...current,
      ...partial,
      featureFlags: {
        ...current.featureFlags,
        ...(partial.featureFlags || {})
      },
      lastUpdatedBy: operator,
      lastUpdatedAt: new Date().toISOString()
    };

    const { data: updatedRow, error } = await supabase
      .from('governance_system_config')
      .update({ ...configToRow(merged), last_updated_by: operator })
      .eq('id', 1)
      .select()
      .single();
    if (error || !updatedRow) {
      throw new Error(error?.message || 'Failed to save system governance config');
    }

    const updated = rowToConfig(updatedRow);

    await stakeholderStore.logAudit({
      action: 'SYSTEM_CONFIG_CHANGE',
      targetType: 'SYSTEM_RULE',
      targetId: 'sys-config-global',
      targetName: 'Global Platform Governance Config',
      details: `Executive Owner modified system settings: ${Object.keys(partial).join(', ')}. System Mode: ${updated.systemMode.toUpperCase()}.`,
      executedBy: operator,
      severity: updated.systemMode === 'emergency_lock' || updated.systemMode === 'maintenance' ? 'critical' : 'info'
    });

    return updated;
  },

  toggleFeatureFlag: async (
    flagKey: keyof SystemGovernanceConfig['featureFlags'],
    enabled: boolean,
    operator: string = 'Executive Owner'
  ): Promise<SystemGovernanceConfig> => {
    const current = await systemGovernanceStore.getConfig();
    const updatedFlags = {
      ...current.featureFlags,
      [flagKey]: enabled
    };

    const updated = await systemGovernanceStore.updateConfig({ featureFlags: updatedFlags }, operator);

    await stakeholderStore.logAudit({
      action: 'SYSTEM_CONFIG_CHANGE',
      targetType: 'FEATURE_FLAG',
      targetId: `flag-${flagKey}`,
      targetName: `Module Flag: ${flagKey}`,
      details: `Feature "${flagKey}" set to ${enabled ? 'ENABLED' : 'DISABLED'} across platform.`,
      executedBy: operator,
      severity: 'warning'
    });

    return updated;
  },

  resetToDefaults: async (operator: string = 'Executive Owner'): Promise<SystemGovernanceConfig> => {
    const { data: updatedRow, error } = await supabase
      .from('governance_system_config')
      .update({ ...configToRow(DEFAULT_CONFIG), last_updated_by: operator })
      .eq('id', 1)
      .select()
      .single();
    if (error || !updatedRow) {
      throw new Error(error?.message || 'Failed to reset system governance config');
    }

    await stakeholderStore.logAudit({
      action: 'SYSTEM_CONFIG_CHANGE',
      targetType: 'SYSTEM_RULE',
      targetId: 'sys-reset',
      targetName: 'Factory Reset',
      details: 'Restored all system governance rules and parameters to standard baseline defaults.',
      executedBy: operator,
      severity: 'warning'
    });

    return rowToConfig(updatedRow);
  }
};
