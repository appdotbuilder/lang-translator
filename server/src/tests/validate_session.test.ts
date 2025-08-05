
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { usersTable, userSessionsTable } from '../db/schema';
import { validateSession } from '../handlers/validate_session';

const testUser = {
  email: 'test@example.com',
  password_hash: 'hashed_password',
  first_name: 'John',
  last_name: 'Doe'
};

describe('validateSession', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should return user for valid session', async () => {
    // Create test user
    const userResult = await db.insert(usersTable)
      .values(testUser)
      .returning()
      .execute();
    
    const user = userResult[0];

    // Create valid session (expires in 1 hour)
    const sessionId = 'valid_session_123';
    const expiresAt = new Date();
    expiresAt.setHours(expiresAt.getHours() + 1);

    await db.insert(userSessionsTable)
      .values({
        id: sessionId,
        user_id: user.id,
        expires_at: expiresAt
      })
      .execute();

    const result = await validateSession(sessionId);

    expect(result).not.toBeNull();
    expect(result!.id).toEqual(user.id);
    expect(result!.email).toEqual('test@example.com');
    expect(result!.first_name).toEqual('John');
    expect(result!.last_name).toEqual('Doe');
    expect(result!.password_hash).toEqual(''); // Should be excluded
    expect(result!.created_at).toBeInstanceOf(Date);
    expect(result!.last_login).toBeNull();
  });

  it('should return null for expired session', async () => {
    // Create test user
    const userResult = await db.insert(usersTable)
      .values(testUser)
      .returning()
      .execute();
    
    const user = userResult[0];

    // Create expired session (expired 1 hour ago)
    const sessionId = 'expired_session_123';
    const expiresAt = new Date();
    expiresAt.setHours(expiresAt.getHours() - 1);

    await db.insert(userSessionsTable)
      .values({
        id: sessionId,
        user_id: user.id,
        expires_at: expiresAt
      })
      .execute();

    const result = await validateSession(sessionId);

    expect(result).toBeNull();
  });

  it('should return null for non-existent session', async () => {
    const result = await validateSession('non_existent_session');

    expect(result).toBeNull();
  });

  it('should handle user with last_login date', async () => {
    // Create test user with last_login
    const lastLogin = new Date('2024-01-15T10:30:00Z');
    const userWithLogin = {
      ...testUser,
      last_login: lastLogin
    };

    const userResult = await db.insert(usersTable)
      .values(userWithLogin)
      .returning()
      .execute();
    
    const user = userResult[0];

    // Create valid session
    const sessionId = 'session_with_login';
    const expiresAt = new Date();
    expiresAt.setHours(expiresAt.getHours() + 1);

    await db.insert(userSessionsTable)
      .values({
        id: sessionId,
        user_id: user.id,
        expires_at: expiresAt
      })
      .execute();

    const result = await validateSession(sessionId);

    expect(result).not.toBeNull();
    expect(result!.last_login).toBeInstanceOf(Date);
    expect(result!.last_login).toEqual(lastLogin);
  });
});
