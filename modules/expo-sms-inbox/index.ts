import ExpoSmsInboxModule from './src/ExpoSmsInboxModule';

export interface SmsMessage {
  id: string;
  address: string;
  body: string;
  date: number;
  type: number;
}

export async function getSmsList(): Promise<SmsMessage[]> {
  console.log('[ExpoSmsInbox] Calling native getSmsList...');
  try {
    const result = await ExpoSmsInboxModule.getSmsList();
    console.log(`[ExpoSmsInbox] Received ${result.length} SMS messages from native module`);
    return result;
  } catch (error) {
    console.error('[ExpoSmsInbox] Error reading SMS:', error);
    throw error;
  }
}
