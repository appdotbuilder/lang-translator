
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { usersTable, userSessionsTable } from '../db/schema';
import { type RegisterUserInput } from '../schema';
import { registerUser } from '../handlers/register_user';
import { eq } from 'drizzle-orm';

// Test input data
const testInput: RegisterUserInput = {
  email: 'test@example.com',
  password: 'testpassword123',
  first_name: 'John',
  last_name: 'Doe'
};

describe('registerUser', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should register a new user', async () => {
    const result = await registerUser(testInput);

    // Validate response structure
    expect(result.user.email).toEqual('test@example.com');
    expect(result.user.first_name).toEqual('John');
    expect(result.user.last_name).toEqual('Doe');
    expect(result.user.id).toBeDefined();
    expect(result.user.created_at).toBeInstanceOf(Date);
    expect(result.user.last_login).toBeNull();
    expect(result.session_id).toBeDefined();
    expect(typeof result.session_id).toBe('string');
  });

  it('should save user to database', async () => {
    const result = await registerUser(testInput);

    // Query user from database
    const users = await db.select()
      .from(usersTable)
      .where(eq(usersTable.id, result.user.id))
      .execute();

    expect(users).toHaveLength(1);
    expect(users[0].email).toEqual('test@example.com');
    expect(users[0].first_name).toEqual('John');
    expect(users[0].last_name).toEqual('Doe');
    expect(users[0].password_hash).toBeDefined();
    expect(users[0].password_hash).not.toEqual('testpassword123'); // Should be hashed
    expect(users[0].created_at).toBeInstanceOf(Date);
  });

  it('should create user session', async () => {
    const result = await registerUser(testInput);

    // Query session from database
    const sessions = await db.select()
      .from(userSessionsTable)
      .where(eq(userSessionsTable.id, result.session_id))
      .execute();

    expect(sessions).toHaveLength(1);
    expect(sessions[0].user_id).toEqual(result.user.id);
    expect(sessions[0].expires_at).toBeInstanceOf(Date);
    expect(sessions[0].expires_at > new Date()).toBe(true); // Should expire in future
    expect(sessions[0].created_at).toBeInstanceOf(Date);
  });

  it('should reject duplicate email registration', async () => {
    // Register first user
    await registerUser(testInput);

    // Try to register with same email
    await expect(registerUser(testInput)).rejects.toThrow(/email already registered/i);
  });

  it('should reject duplicate email with different case', async () => {
    // Register first user
    await registerUser(testInput);

    // Try to register with same email in different case
    const duplicateInput = {
      ...testInput,
      email: 'TEST@EXAMPLE.COM'
    };

    await expect(registerUser(duplicateInput)).rejects.toThrow(/email already registered/i);
  });

  it('should handle different user data correctly', async () => {
    const differentInput: RegisterUserInput = {
      email: 'jane@example.com',
      password: 'securepassword456',
      first_name: 'Jane',
      last_name: 'Smith'
    };

    const result = await registerUser(differentInput);

    expect(result.user.email).toEqual('jane@example.com');
    expect(result.user.first_name).toEqual('Jane');
    expect(result.user.last_name).toEqual('Smith');
    expect(result.session_id).toBeDefined();
  });
});
