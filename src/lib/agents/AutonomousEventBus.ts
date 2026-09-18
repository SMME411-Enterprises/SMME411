// src/lib/agents/AutonomousEventBus.ts
/**
 * SMME411 Autonomous Event-Driven Agent Bus
 * Bridges operational events (POS surges, compliance expiry dates, inventory low watermarks,
 * bank statement uploads) with autonomous AI micro-agents for zero-touch remediation.
 */

export interface SystemEvent {
  id: string;
  eventType: 'COMPLIANCE_EXPIRING' | 'POS_SALES_SURGE' | 'INVENTORY_STOCKOUT_RISK' | 'BANK_DISCREPANCY_FLAG' | 'GRANT_OPPORTUNITY_MATCHED';
  source: string;
  merchantId: string;
  merchantName: string;
  payload: Record<string, any>;
  timestamp: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
}

export interface AgentAutonomousAction {
  id: string;
  eventId: string;
  agentId: string;
  agentName: string;
  actionType: 'WHATSAPP_ALERT_DISPATCHED' | 'SARS_RENEWAL_PACKAGE_GENERATED' | 'BULK_PO_DRAFTED' | 'TRUST_SCORE_ADJUSTED' | 'FUNDER_PROPOSAL_DISPATCHED';
  summary: string;
  executedAt: string;
  status: 'executed' | 'pending_approval' | 'reverted';
}

class AutonomousEventBusManager {
  private eventHistory: SystemEvent[] = [
    {
      id: 'EVT-2026-901',
      eventType: 'COMPLIANCE_EXPIRING',
      source: 'SARS Compliance Watcher',
      merchantId: 'biz-soweto-001',
      merchantName: 'Dube Spaza Emporium',
      payload: {
        document: 'SARS Tax Compliance PIN',
        daysUntilExpiry: 7,
        pinReference: '9902188401'
      },
      timestamp: '2026-08-31T08:30:00Z',
      severity: 'high'
    },
    {
      id: 'EVT-2026-902',
      eventType: 'INVENTORY_STOCKOUT_RISK',
      source: 'POS Sales Velocity Monitor',
      merchantId: 'biz-soweto-001',
      merchantName: 'Dube Spaza Emporium',
      payload: {
        sku: 'MAIZE-MEAL-10KG',
        productName: 'Iwisa Super Maize Meal 10kg',
        currentStock: 4,
        dailyDepletionRate: 6.5,
        estimatedStockoutHours: 14
      },
      timestamp: '2026-08-31T12:15:00Z',
      severity: 'medium'
    },
    {
      id: 'EVT-2026-903',
      eventType: 'GRANT_OPPORTUNITY_MATCHED',
      source: 'Funder Ecosystem Matcher',
      merchantId: 'biz-soweto-001',
      merchantName: 'Dube Spaza Emporium',
      payload: {
        grantName: 'Gauteng Township Tech & Equipment Grant 2026',
        funder: 'GDED / TEP',
        potentialAmount: 150000.00,
        matchingScore: 96
      },
      timestamp: '2026-08-31T14:00:00Z',
      severity: 'low'
    }
  ];

  private autonomousActions: AgentAutonomousAction[] = [
    {
      id: 'ACT-2026-441',
      eventId: 'EVT-2026-901',
      agentId: 'agent-compliance-guard',
      agentName: 'SARS & CIPC Compliance Agent',
      actionType: 'WHATSAPP_ALERT_DISPATCHED',
      summary: 'Triggered proactive WhatsApp renewal checklist & eFiling pre-fill packet for Dube Spaza (Tax PIN expiring in 7 days).',
      executedAt: '2026-08-31T08:30:10Z',
      status: 'executed'
    },
    {
      id: 'ACT-2026-442',
      eventId: 'EVT-2026-902',
      agentId: 'agent-supply-chain',
      agentName: 'Township Wholesale Buying Agent',
      actionType: 'BULK_PO_DRAFTED',
      summary: 'Drafted collective bulk restock PO for 50x Iwisa Maize Meal with Tiger Brands / Makro group discount (-14% margin saving).',
      executedAt: '2026-08-31T12:15:20Z',
      status: 'executed'
    },
    {
      id: 'ACT-2026-443',
      eventId: 'EVT-2026-903',
      agentId: 'agent-funder-matchmaker',
      agentName: 'Capital & Grant Matchmaker Agent',
      actionType: 'FUNDER_PROPOSAL_DISPATCHED',
      summary: 'Auto-compiled Level 4 Business Passport packet and submitted Expression of Interest to GDED Township Grant portal.',
      executedAt: '2026-08-31T14:00:15Z',
      status: 'executed'
    }
  ];

  public getEvents(): SystemEvent[] {
    return [...this.eventHistory];
  }

  public getAutonomousActions(): AgentAutonomousAction[] {
    return [...this.autonomousActions];
  }

  public publishEvent(eventData: Omit<SystemEvent, 'id' | 'timestamp'>): { event: SystemEvent; triggeredAction: AgentAutonomousAction } {
    const id = `EVT-${Date.now().toString(36).toUpperCase()}`;
    const timestamp = new Date().toISOString();

    const event: SystemEvent = {
      ...eventData,
      id,
      timestamp
    };

    this.eventHistory.unshift(event);

    // Auto-resolve action with micro-agent
    let agentId = 'agent-compliance-guard';
    let agentName = 'Autonomous Operational Dispatcher';
    let actionType: AgentAutonomousAction['actionType'] = 'WHATSAPP_ALERT_DISPATCHED';
    let summary = `Autonomous event processed for ${event.merchantName}.`;

    if (event.eventType === 'COMPLIANCE_EXPIRING') {
      agentId = 'agent-compliance-guard';
      agentName = 'SARS & CIPC Compliance Agent';
      actionType = 'SARS_RENEWAL_PACKAGE_GENERATED';
      summary = `Auto-compiled statutory renewal packet and notified ${event.merchantName} via WhatsApp.`;
    } else if (event.eventType === 'INVENTORY_STOCKOUT_RISK') {
      agentId = 'agent-supply-chain';
      agentName = 'Township Wholesale Buying Agent';
      actionType = 'BULK_PO_DRAFTED';
      summary = `Generated supplier restock requisition order with pooled township discount for ${event.merchantName}.`;
    } else if (event.eventType === 'GRANT_OPPORTUNITY_MATCHED') {
      agentId = 'agent-funder-matchmaker';
      agentName = 'Capital & Grant Matchmaker Agent';
      actionType = 'FUNDER_PROPOSAL_DISPATCHED';
      summary = `Compiled verified Business Passport dossier and scheduled funder application review.`;
    }

    const action: AgentAutonomousAction = {
      id: `ACT-${Date.now().toString(36).toUpperCase()}`,
      eventId: id,
      agentId,
      agentName,
      actionType,
      summary,
      executedAt: new Date().toISOString(),
      status: 'executed'
    };

    this.autonomousActions.unshift(action);
    return { event, triggeredAction: action };
  }
}

export const autonomousEventBus = new AutonomousEventBusManager();
