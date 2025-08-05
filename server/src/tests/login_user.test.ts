
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { usersTable, userSessionsTable } from '../db/schema';
import { type LoginUserInput } from '../schema';
import { loginUser } from '../handlers/login_user';
import { eq } from 'drizzle-orm';

describe('loginUser', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  const testUser = {
    email: 'test@example.com',
    password_hash: 'hashed_password_123',
    first_name: 'John',
    last_name: 'Doe'
  };

  const loginInput: LoginUserInput = {
    email: 'test@example.com',
    password: 'password123'
  };

  it('should login user successfully', async () => {
    // Create test user
    const users = await db.insert(usersTable)
      .values(testUser)
      .returning()
      .execute();

    const createdUser = users[0];

    const result = await loginUser(loginInput);

    // Verify user data
    expect(result.user.id).toEqual(createdUser.id);
    expect(result.user.email).toEqual('test@example.com');
    expect(result.user.first_name).toEqual('John');
    expect(result.user.last_name).toEqual('Doe');
    expect(result.user.created_at).toBeInstanceOf(Date);
    expect(result.user.last_login).toBeInstanceOf(Date);

    // Verify session ID is generated
    expect(result.session_id).toBeDefined();
    expect(typeof result.session_id).toBe('string');
    expect(result.session_id.length).toBeGreaterThan(0);
  });

  it('should update last_login timestamp', async () => {
    // Create test user
    const users = await db.insert(usersTable)
      .values(testUser)
      .returning()
      .execute();

    const createdUser = users[0];
    const originalLastLogin = createdUser.last_login;

    await loginUser(loginInput);

    // Check that last_login was updated
    const updatedUsers = await db.select()
      .from(usersTable)
      .where(eq(usersTable.id, createdUser.id))
      .execute();

    const updatedUser = updatedUsers[0];
    expect(updatedUser.last_login).toBeInstanceOf(Date);
    expect(updatedUser.last_login).not.toEqual(originalLastLogin);
  });

  it('should create user session', async () => {
    // Create test user
    await db.insert(usersTable)
      .values(testUser)
      .returning()
      .execute();

    const result = await loginUser(loginInput);

    // Check that session was created
    const sessions = await db.select()
      .from(userSessionsTable)
      .where(eq(userSessionsTable.id, result.session_id))
      .execute();

    expect(sessions).toHaveLength(1);
    
    const session = sessions[0];
    expect(session.id).toEqual(result.session_id);
    expect(session.user_id).toEqual(result.user.id);
    expect(session.expires_at).toBeInstanceOf(Date);
    expect(session.created_at).toBeInstanceOf(Date);

    // Verify session expires in the future (within 24 hours)
    const now = new Date();
    const twentyFourHoursFromNow = new Date(now.getTime() + 24 * 60 * 60 * 1000);
    expect(session.expires_at > now).toBe(true);
    expect(session.expires_at <= twentyFourHoursFromNow).toBe(true);
  });

  it('should throw error for non-existent user', async () => {
    const invalidInput: LoginUserInput = {
      email: 'nonexistent@example.com',
      password: 'password123'
    };

    await expect(loginUser(invalidInput)).rejects.toThrow(/invalid email or password/i);
  });

  it('should not return password hash in response', async () => {
    // Create test user
    await db.insert(usersTable)
      .values(testUser)
      .returning()
      .execute();

    const result = await loginUser(loginInput);

    // Verify password_hash is not included in the response
    expect('password_hash' in result.user).toBe(false);
    expect(result.user).not.toHaveProperty('password_hash');
  });
});
