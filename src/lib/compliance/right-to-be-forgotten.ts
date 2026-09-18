// src/lib/compliance/right-to-be-forgotten.ts

import { supabase } from '../db/supabase';

export class RightToBeForgotten {
  private async checkBackup(userId: string): Promise<boolean> {
    try {
      // Query if any backups are stored for this user in database
      const { data, error } = await supabase
        .from('backups')
        .select('id')
        .eq('user_id', userId)
        .limit(1);
      
      if (error) return false;
      return data && data.length > 0;
    } catch (e) {
      return false;
    }
  }

  private async deleteUserData(userId: string): Promise<void> {
    // Delete user data across tables to ensure compliance with the POPIA "Right to be Forgotten"
    await supabase.from('profiles').delete().eq('id', userId);
    await supabase.from('businesses').delete().eq('owner_id', userId);
  }

  async execute(userId: string): Promise<boolean> {
    const backupExists = await this.checkBackup(userId);
    if (backupExists) {
      throw new Error('Cannot delete user: Backup files still exist. Must purge backups first.');
    }
    await this.deleteUserData(userId);
    return true;
  }
}
