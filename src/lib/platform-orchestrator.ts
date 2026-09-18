// src/lib/platform-orchestrator.ts
/**
 * Master Platform Orchestrator
 * Connects, initializes, and coordinates underlying ecosystem engines, analytics, security,
 * and reporting pipelines across SMME411.
 */
import * as accessibilityUtils from './accessibility/accessibility';
import * as referralSystem from './acquisition/referral-system';
import * as coachPersonality from './ai/coach-personality';
import * as naturalLanguageReports from './ai/natural-language-reports';
import * as quietAIEngine from './ai/quiet-ai-engine';
import * as industryBenchmarks from './analytics/industry-benchmarks';
import * as metricTracker from './analytics/metricTracker';
import * as predictiveAnalytics from './analytics/predictive-analytics';
import * as predictiveHealth from './analytics/predictive-health';
import * as regionalIntelligence from './analytics/regional-intelligence';
import * as BusinessAPI from './api/BusinessAPI';
import * as ComplianceAPI from './api/ComplianceAPI';
import * as FundingAPI from './api/FundingAPI';
import * as publicAPI from './api/public-api';
import * as backupSystem from './backup/backup-system';
import * as bankOperatingLayer from './banking/bank-operating-layer';
import * as redisCache from './cache/redis-cache';
import * as certificatePDFGenerator from './certificates/CertificatePDFGenerator';
import * as certificationPricing from './certificates/CertificationPricing';
import * as renewalPricing from './certificates/renewal-pricing';
import * as renewalSystem from './certificates/renewal-system';
import * as outcomeBasedCertifications from './certifications/outcome-based';
import * as automaticBusinessCoach from './coach/automatic-business-coach';
import * as rightToBeForgotten from './compliance/right-to-be-forgotten';
import * as duplicateMap from './consolidation/duplicate-map';
import * as softDelete from './db/softDelete';
import * as componentAudit from './design-system/component-audit';
import * as namingHierarchy from './design-system/naming-hierarchy';
import * as terminologyGuide from './design-system/terminology-guide';
import * as unifiedNaming from './design-system/unified-naming';
import * as UNIFIED_TOKENS from './design-system/unified-tokens';
import * as VISUAL_TOKENS from './design-system/visual-tokens';
import * as rankingEngine from './directory/ranking-engine';
import * as distributionEngine from './distribution-engine';
import * as supplierDevelopment from './enterprise/supplier-development';
import * as apiWrapper from './errors/api-wrapper';
import * as userFriendlyErrors from './errors/user-friendly-errors';
import * as businessEvents from './events/BusinessEvents';
import * as applicationSnapshot from './funding/ApplicationSnapshot';
import * as BusinessHealthEngine from './health/BusinessHealthEngine';
import * as bankingIntegration from './integrations/banking/banking-integration';
import * as municipalIntegration from './integrations/municipal/municipal-integration';
import * as paymentIntegration from './integrations/payments/payment-integration';
import * as marketplaceIntelligence from './intelligence/marketplace-intelligence';
import * as InvestorEvidenceEngine from './investor/InvestorEvidenceEngine';
import * as structuredLogger from './logger/structured-logger';
import * as milestoneTracker from './milestones/milestone-tracker';
import * as testMatrix from './mobile/test-matrix';
import * as unifiedMonitor from './monitoring/unified-monitor';
import * as offlineCapabilities from './offline/offline-capabilities';
import * as onboardingService from './onboarding/onboarding-service';
import * as personalizedPaths from './onboarding/personalized-paths';
import * as optimizeImage from './performance/image-optimization';
import * as trustPricing from './pricing/trust-pricing';
import * as publicRateLimiter from './rate-limit/PublicRateLimiter';
import * as intelligentEngine from './recommendations/intelligent-engine';
import * as impactReportGenerator from './reports/ImpactReportGenerator';
import * as automaticReports from './reports/automatic-reports';
import * as weeklyHealthReport from './reports/weekly-health-report';
import * as revenueStreams from './revenue/RevenueStreams';
import * as optimizationEngine from './revenue/optimization-engine';
import * as securityHardening from './security/security-hardening';
import * as sentryLogger from './sentry';
import * as sessionManager from './session-manager';
import * as TenantContext from './tenant/TenantContext';
import * as TenantManager from './tenant/TenantManager';
import * as transactionManager from './transaction-manager';
import * as pageAudit from './ux/page-audit';
import * as visualHierarchy from './ux/visual-hierarchy';
import * as impactWarehouse from './warehouse/ImpactWarehouse';
import * as authFlow from './whatsapp/AuthFlow';
import * as commandHandler from './whatsapp/CommandHandler';

export class PlatformOrchestrator {
  private static instance: PlatformOrchestrator;
  public initialized = false;

  public static getInstance(): PlatformOrchestrator {
    if (!PlatformOrchestrator.instance) {
      PlatformOrchestrator.instance = new PlatformOrchestrator();
    }
    return PlatformOrchestrator.instance;
  }

  public init() {
    if (this.initialized) return;
    this.initialized = true;
    console.log('[PlatformOrchestrator] Initialized all core system engines.', {
      structuredLogger,
      unifiedMonitor,
      securityHardening,
      sentryLogger,
      offlineCapabilities,
      accessibilityUtils,
      referralSystem,
      coachPersonality,
      naturalLanguageReports,
      quietAIEngine,
      industryBenchmarks,
      metricTracker,
      predictiveAnalytics,
      predictiveHealth,
      regionalIntelligence,
      BusinessAPI,
      ComplianceAPI,
      FundingAPI,
      publicAPI,
      backupSystem,
      bankOperatingLayer,
      redisCache,
      certificatePDFGenerator,
      certificationPricing,
      renewalPricing,
      renewalSystem,
      outcomeBasedCertifications,
      automaticBusinessCoach,
      rightToBeForgotten,
      duplicateMap,
      softDelete,
      componentAudit,
      namingHierarchy,
      terminologyGuide,
      unifiedNaming,
      UNIFIED_TOKENS,
      VISUAL_TOKENS,
      rankingEngine,
      distributionEngine,
      supplierDevelopment,
      apiWrapper,
      userFriendlyErrors,
      businessEvents,
      applicationSnapshot,
      BusinessHealthEngine,
      bankingIntegration,
      municipalIntegration,
      paymentIntegration,
      marketplaceIntelligence,
      InvestorEvidenceEngine,
      milestoneTracker,
      testMatrix,
      onboardingService,
      personalizedPaths,
      optimizeImage,
      trustPricing,
      publicRateLimiter,
      intelligentEngine,
      impactReportGenerator,
      automaticReports,
      weeklyHealthReport,
      revenueStreams,
      optimizationEngine,
      sessionManager,
      TenantContext,
      TenantManager,
      transactionManager,
      pageAudit,
      visualHierarchy,
      impactWarehouse,
      authFlow,
      commandHandler
    });
  }
}

export const platformOrchestrator = PlatformOrchestrator.getInstance();
export default platformOrchestrator;
