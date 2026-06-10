/**
 * Command Centre Role-Based Access Control Configuration
 */

export enum CommandRole {
  DIRECTOR = 'director',      // Full access: deploy, configure, manage
  ADMIN = 'admin',            // Manage users, view analytics
  OPERATOR = 'operator',      // Deploy agents, run workflows
  VIEWER = 'viewer'           // Read-only access
}

export interface CommandCentreAccess {
  canDeploy: boolean;
  canManageAgents: boolean;
  canRunWorkflows: boolean;
  canViewLogs: boolean;
  canManageUsers: boolean;
}

export class CommandCentreAuth {
  private users: Record<string, { role: CommandRole; name: string }> = {
    'admin1': { role: CommandRole.DIRECTOR, name: 'Coach Thokozani (Director)' },
    'admin2': { role: CommandRole.ADMIN, name: 'Sihle Ngcobo (SysAdmin)' },
    'admin3': { role: CommandRole.OPERATOR, name: 'Mbali Nkosi (Operator)' },
    'admin4': { role: CommandRole.VIEWER, name: 'Audit Team (Viewer)' }
  };

  public async getUser(userId: string) {
    return this.users[userId] || { role: CommandRole.VIEWER, name: 'Guest Auditor' };
  }

  public async verifyAccess(userId: string, requiredRole: CommandRole): Promise<boolean> {
    const user = await this.getUser(userId);
    const roleHierarchy: Record<CommandRole, number> = {
      [CommandRole.DIRECTOR]: 4,
      [CommandRole.ADMIN]: 3,
      [CommandRole.OPERATOR]: 2,
      [CommandRole.VIEWER]: 1
    };
    
    return roleHierarchy[user.role] >= roleHierarchy[requiredRole];
  }
  
  public async getCommandCentreAccess(userId: string): Promise<CommandCentreAccess> {
    const user = await this.getUser(userId);
    
    return {
      canDeploy: user.role === CommandRole.DIRECTOR || user.role === CommandRole.ADMIN,
      canManageAgents: user.role === CommandRole.DIRECTOR || user.role === CommandRole.ADMIN,
      canRunWorkflows: user.role !== CommandRole.VIEWER,
      canViewLogs: true,
      canManageUsers: user.role === CommandRole.DIRECTOR
    };
  }
}

export const ccAuth = new CommandCentreAuth();
