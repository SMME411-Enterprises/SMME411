import { safeStorage } from './safeStorage';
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

const STORAGE_KEY_SYSTEM_CONFIG = 'smme411_system_governance_config_v1';

const DEFAULT_CONFIG: SystemGovernanceConfig = {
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

export const systemGovernanceStore = {
  getConfig: (): SystemGovernanceConfig => {
    try {
      const raw = safeStorage.getItem(STORAGE_KEY_SYSTEM_CONFIG);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.systemMode) {
          return {
            ...DEFAULT_CONFIG,
            ...parsed,
            featureFlags: {
              ...DEFAULT_CONFIG.featureFlags,
              ...(parsed.featureFlags || {})
            }
          };
        }
      }
    } catch (e) {
      console.warn('[systemGovernanceStore] Failed to read config', e);
    }
    // Return default
    safeStorage.setItem(STORAGE_KEY_SYSTEM_CONFIG, JSON.stringify(DEFAULT_CONFIG));
    return DEFAULT_CONFIG;
  },

  updateConfig: (
    partial: Partial<SystemGovernanceConfig>,
    operator: string = 'Executive Owner'
  ): SystemGovernanceConfig => {
    const current = systemGovernanceStore.getConfig();
    const updated: SystemGovernanceConfig = {
      ...current,
      ...partial,
      featureFlags: {
        ...current.featureFlags,
        ...(partial.featureFlags || {})
      },
      lastUpdatedBy: operator,
      lastUpdatedAt: new Date().toISOString()
    };

    safeStorage.setItem(STORAGE_KEY_SYSTEM_CONFIG, JSON.stringify(updated));

    // Audit Logging
    stakeholderStore.logAudit({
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

  toggleFeatureFlag: (
    flagKey: keyof SystemGovernanceConfig['featureFlags'],
    enabled: boolean,
    operator: string = 'Executive Owner'
  ): SystemGovernanceConfig => {
    const current = systemGovernanceStore.getConfig();
    const updatedFlags = {
      ...current.featureFlags,
      [flagKey]: enabled
    };

    const updated = systemGovernanceStore.updateConfig({ featureFlags: updatedFlags }, operator);

    stakeholderStore.logAudit({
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

  resetToDefaults: (operator: string = 'Executive Owner'): SystemGovernanceConfig => {
    safeStorage.setItem(STORAGE_KEY_SYSTEM_CONFIG, JSON.stringify(DEFAULT_CONFIG));
    stakeholderStore.logAudit({
      action: 'SYSTEM_CONFIG_CHANGE',
      targetType: 'SYSTEM_RULE',
      targetId: 'sys-reset',
      targetName: 'Factory Reset',
      details: 'Restored all system governance rules and parameters to standard baseline defaults.',
      executedBy: operator,
      severity: 'warning'
    });
    return DEFAULT_CONFIG;
  }
};
