
import { db } from '../db';
import { userSessionsTable } from '../db/schema';
import { eq } from 'drizzle-orm';

export async function logoutUser(sessionId: string): Promise<{ success: boolean }> {
  try {
    // Delete the session record to invalidate it
    const result = await db.delete(userSessionsTable)
      .where(eq(userSessionsTable.id, sessionId))
      .execute();

    // Return success regardless of whether a session was found and deleted
    // This prevents information leakage about valid session IDs
    return { success: true };
  } catch (error) {
    console.error('Logout failed:', error);
    throw error;
  }
}
