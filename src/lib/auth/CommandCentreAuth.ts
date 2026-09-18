/**
 * Command Centre Role-Based Access Control Configuration with LocalStorage Persistence
 */

export enum CommandRole {
  DIRECTOR = 'director',      // Full access: deploy, configure, manage, create users
  ADMIN = 'admin',            // Monitor system, view analytics, logs
}

export interface CommandCentreAccess {
  canDeploy: boolean;
  canManageAgents: boolean;
  canRunWorkflows: boolean;
  canViewLogs: boolean;
  canManageUsers: boolean;
}

export interface CommandCentreUser {
  username: string;
  name: string;
  role: CommandRole;
  password?: string; // Stored in sandbox for simulation
}

export class CommandCentreAuth {
  private defaultDirector: CommandCentreUser = {
    username: 'director',
    name: 'Coach Thokozani',
    role: CommandRole.DIRECTOR,
    password: 'DirectorSecure2026!'
  };

  constructor() {
    this.initStorage();
  }

  private initStorage() {
    if (typeof window !== 'undefined') {
      const stored = localStorage.getItem('cc_users');
      if (!stored) {
        // Initialize with default director
        const initialUsers: Record<string, CommandCentreUser> = {
          'director': this.defaultDirector
        };
        localStorage.setItem('cc_users', JSON.stringify(initialUsers));
      }
    }
  }

  private getAllUsers(): Record<string, CommandCentreUser> {
    if (typeof window === 'undefined') return { 'director': this.defaultDirector };
    const stored = localStorage.getItem('cc_users');
    if (!stored) return { 'director': this.defaultDirector };
    try {
      return JSON.parse(stored);
    } catch (e) {
      return { 'director': this.defaultDirector };
    }
  }

  public async getUser(username: string): Promise<CommandCentreUser | null> {
    const users = this.getAllUsers();
    return users[username.toLowerCase()] || null;
  }

  public async getRegisteredAdmins(): Promise<CommandCentreUser[]> {
    const users = this.getAllUsers();
    return Object.values(users).filter(u => u.role === CommandRole.ADMIN);
  }

  public async registerAdmin(username: string, name: string, password: string): Promise<{ success: boolean; error?: string }> {
    const users = this.getAllUsers();
    const normalized = username.toLowerCase().trim();
    if (!normalized || !password || !name) {
      return { success: false, error: 'All fields are required.' };
    }
    if (users[normalized]) {
      return { success: false, error: 'Username already exists.' };
    }
    users[normalized] = {
      username: normalized,
      name,
      role: CommandRole.ADMIN,
      password
    };
    localStorage.setItem('cc_users', JSON.stringify(users));
    return { success: true };
  }

  public async deleteUser(username: string): Promise<{ success: boolean; error?: string }> {
    const users = this.getAllUsers();
    const normalized = username.toLowerCase().trim();
    if (normalized === 'director') {
      return { success: false, error: 'Cannot delete the pre-built Director account.' };
    }
    if (!users[normalized]) {
      return { success: false, error: 'User not found.' };
    }
    delete users[normalized];
    localStorage.setItem('cc_users', JSON.stringify(users));
    return { success: true };
  }

  public async login(username: string, password: string): Promise<CommandCentreUser | null> {
    const users = this.getAllUsers();
    const normalized = username.toLowerCase().trim();
    const user = users[normalized];
    if (user && user.password === password) {
      if (typeof window !== 'undefined') {
        localStorage.setItem('cc_session', normalized);
      }
      return user;
    }
    return null;
  }

  public async getCurrentSessionUser(): Promise<CommandCentreUser | null> {
    if (typeof window === 'undefined') return null;
    const sessionUser = localStorage.getItem('cc_session');
    if (!sessionUser) return null;
    return this.getUser(sessionUser);
  }

  public logout() {
    if (typeof window !== 'undefined') {
      localStorage.removeItem('cc_session');
    }
  }

  public async verifyAccess(username: string, requiredRole: CommandRole): Promise<boolean> {
    const user = await this.getUser(username);
    if (!user) return false;
    if (requiredRole === CommandRole.DIRECTOR) {
      return user.role === CommandRole.DIRECTOR;
    }
    return true; // Admin can view analytics
  }
  
  public async getCommandCentreAccess(username: string): Promise<CommandCentreAccess> {
    const user = await this.getUser(username);
    if (!user) {
      return {
        canDeploy: false,
        canManageAgents: false,
        canRunWorkflows: false,
        canViewLogs: false,
        canManageUsers: false
      };
    }
    
    // "the director should be the only one with authority to allow changes to be made on the system"
    // "admins can monitor the system"
    const isDirector = user.role === CommandRole.DIRECTOR;
    return {
      canDeploy: isDirector,
      canManageAgents: isDirector,
      canRunWorkflows: isDirector,
      canViewLogs: true, // both director and admin can view logs
      canManageUsers: isDirector
    };
  }
}

export const ccAuth = new CommandCentreAuth();
