
import { db } from '../db';
import { usersTable, userSessionsTable } from '../db/schema';
import { type RegisterUserInput, type AuthResponse } from '../schema';
import { eq, sql } from 'drizzle-orm';
import { randomBytes } from 'crypto';

export async function registerUser(input: RegisterUserInput): Promise<AuthResponse> {
  try {
    // Check if email is already registered (case-insensitive)
    const existingUser = await db.select()
      .from(usersTable)
      .where(sql`lower(${usersTable.email}) = lower(${input.email})`)
      .execute();

    if (existingUser.length > 0) {
      throw new Error('Email already registered');
    }

    // Hash the password (simple implementation - in production use bcrypt)
    const password_hash = Buffer.from(input.password).toString('base64');

    // Create new user record
    const userResult = await db.insert(usersTable)
      .values({
        email: input.email,
        password_hash,
        first_name: input.first_name,
        last_name: input.last_name
      })
      .returning()
      .execute();

    const user = userResult[0];

    // Generate session token
    const session_id = randomBytes(32).toString('hex');
    const expires_at = new Date();
    expires_at.setDate(expires_at.getDate() + 30); // 30 days from now

    // Create user session
    await db.insert(userSessionsTable)
      .values({
        id: session_id,
        user_id: user.id,
        expires_at
      })
      .execute();

    // Return user data without password hash and session ID
    return {
      user: {
        id: user.id,
        email: user.email,
        first_name: user.first_name,
        last_name: user.last_name,
        created_at: user.created_at,
        last_login: user.last_login
      },
      session_id
    };
  } catch (error) {
    console.error('User registration failed:', error);
    throw error;
  }
}
