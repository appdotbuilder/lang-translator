
import { db } from '../db';
import { userSessionsTable, usersTable } from '../db/schema';
import { type User } from '../schema';
import { eq, and, gte } from 'drizzle-orm';

export async function validateSession(sessionId: string): Promise<User | null> {
  try {
    const now = new Date();
    
    // Query session with user join, checking expiration
    const results = await db.select({
      user_id: usersTable.id,
      email: usersTable.email,
      first_name: usersTable.first_name,
      last_name: usersTable.last_name,
      created_at: usersTable.created_at,
      last_login: usersTable.last_login,
      expires_at: userSessionsTable.expires_at
    })
    .from(userSessionsTable)
    .innerJoin(usersTable, eq(userSessionsTable.user_id, usersTable.id))
    .where(
      and(
        eq(userSessionsTable.id, sessionId),
        gte(userSessionsTable.expires_at, now)
      )
    )
    .execute();

    if (results.length === 0) {
      return null;
    }

    const result = results[0];
    
    return {
      id: result.user_id,
      email: result.email,
      password_hash: '', // Excluded for security
      first_name: result.first_name,
      last_name: result.last_name,
      created_at: result.created_at,
      last_login: result.last_login
    };
  } catch (error) {
    console.error('Session validation failed:', error);
    throw error;
  }
}
