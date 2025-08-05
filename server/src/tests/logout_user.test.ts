
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { usersTable, userSessionsTable } from '../db/schema';
import { logoutUser } from '../handlers/logout_user';
import { eq } from 'drizzle-orm';

describe('logoutUser', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should delete existing session and return success', async () => {
    // Create a test user first
    const userResult = await db.insert(usersTable)
      .values({
        email: 'test@example.com',
        password_hash: 'hashed_password',
        first_name: 'Test',
        last_name: 'User'
      })
      .returning()
      .execute();

    const userId = userResult[0].id;
    const sessionId = 'test-session-123';

    // Create a test session
    await db.insert(userSessionsTable)
      .values({
        id: sessionId,
        user_id: userId,
        expires_at: new Date(Date.now() + 86400000) // 24 hours from now
      })
      .execute();

    // Verify session exists before logout
    const sessionsBefore = await db.select()
      .from(userSessionsTable)
      .where(eq(userSessionsTable.id, sessionId))
      .execute();

    expect(sessionsBefore).toHaveLength(1);

    // Logout user
    const result = await logoutUser(sessionId);

    expect(result.success).toBe(true);

    // Verify session has been deleted
    const sessionsAfter = await db.select()
      .from(userSessionsTable)
      .where(eq(userSessionsTable.id, sessionId))
      .execute();

    expect(sessionsAfter).toHaveLength(0);
  });

  it('should return success even for non-existent session', async () => {
    const nonExistentSessionId = 'non-existent-session-456';

    // Attempt to logout with non-existent session
    const result = await logoutUser(nonExistentSessionId);

    expect(result.success).toBe(true);

    // Verify no sessions exist in database
    const sessions = await db.select()
      .from(userSessionsTable)
      .execute();

    expect(sessions).toHaveLength(0);
  });

  it('should handle empty session id', async () => {
    const result = await logoutUser('');

    expect(result.success).toBe(true);
  });

  it('should not affect other sessions when logging out', async () => {
    // Create a test user
    const userResult = await db.insert(usersTable)
      .values({
        email: 'test@example.com',
        password_hash: 'hashed_password',
        first_name: 'Test',
        last_name: 'User'
      })
      .returning()
      .execute();

    const userId = userResult[0].id;

    // Create multiple sessions
    const session1Id = 'session-1';
    const session2Id = 'session-2';

    await db.insert(userSessionsTable)
      .values([
        {
          id: session1Id,
          user_id: userId,
          expires_at: new Date(Date.now() + 86400000)
        },
        {
          id: session2Id,
          user_id: userId,
          expires_at: new Date(Date.now() + 86400000)
        }
      ])
      .execute();

    // Logout only one session
    const result = await logoutUser(session1Id);

    expect(result.success).toBe(true);

    // Verify only the targeted session was deleted
    const remainingSessions = await db.select()
      .from(userSessionsTable)
      .execute();

    expect(remainingSessions).toHaveLength(1);
    expect(remainingSessions[0].id).toBe(session2Id);
  });
});
