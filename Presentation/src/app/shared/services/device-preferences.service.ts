import { Injectable } from '@angular/core';
import { Preferences } from '@capacitor/preferences';

const MEMBERSHIP_REMINDERS_KEY = 'gymflow.membership-reminders-enabled';

@Injectable({ providedIn: 'root' })
export class DevicePreferencesService {
  async membershipRemindersEnabled(): Promise<boolean> {
    const { value } = await Preferences.get({ key: MEMBERSHIP_REMINDERS_KEY });
    return value === null ? true : value === 'true';
  }

  async setMembershipRemindersEnabled(enabled: boolean): Promise<void> {
    await Preferences.set({
      key: MEMBERSHIP_REMINDERS_KEY,
      value: String(enabled)
    });
  }
}
