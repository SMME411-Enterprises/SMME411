// src/lib/platform-orchestrator.ts
/**
 * Master Platform Orchestrator
 *
 * Previously this imported ~75 server-side modules (backup, banking/payment/
 * municipal integrations, reports, referral system, onboarding service, etc.)
 * purely to hand them to a single console.log call -- nothing here ever
 * called into any of them. Since App.tsx runs this on every page load, that
 * console.log was the reason every one of those modules -- several of which
 * construct a privileged (service-role) Supabase client -- shipped in the
 * browser bundle regardless of whether any UI code actually used them.
 */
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
  }
}

export const platformOrchestrator = PlatformOrchestrator.getInstance();
export default platformOrchestrator;
