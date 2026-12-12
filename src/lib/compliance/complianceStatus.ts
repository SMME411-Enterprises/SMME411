// src/lib/compliance/complianceStatus.ts
//
// The one real verification check for CIPC/SARS status -- used by
// ComplianceStatusBadge.tsx and ComplianceWidget.tsx. ComplianceWidget
// previously re-derived this independently with a weaker heuristic (any
// typed CIPC/SARS number over 3 characters, or a self-declared
// "registered"/"vatRegistered" flag, counted as VERIFIED/ACTIVE) which let
// a business show "compliant" in that widget while ComplianceStatusBadge
// correctly showed it as unverified elsewhere on the same dashboard. Only
// an explicit verified/active flag, or a status already set to a
// verified-equivalent value, counts as real verification.
import { BusinessInfo } from '../../types';

export function isCipcVerified(
  businessInfo?: Partial<BusinessInfo>,
  propCipcVerified?: boolean,
  propCipcStatus?: string
): boolean {
  const cipcStatusVal = (propCipcStatus || businessInfo?.cipcStatus || '').toLowerCase();
  return propCipcVerified ?? businessInfo?.cipc_verified ?? (cipcStatusVal === 'verified');
}

export function isSarsActive(
  businessInfo?: Partial<BusinessInfo>,
  propSarsActive?: boolean,
  propSarsStatus?: string
): boolean {
  const sarsStatusVal = (propSarsStatus || businessInfo?.sarsStatus || '').toLowerCase();
  return propSarsActive ?? businessInfo?.sars_active ?? (sarsStatusVal === 'compliant' || sarsStatusVal === 'active');
}
