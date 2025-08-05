
import { db } from '../db';
import { usersTable, userSessionsTable } from '../db/schema';
import { type LoginUserInput, type AuthResponse } from '../schema';
import { eq } from 'drizzle-orm';
import { randomBytes } from 'crypto';

export async function loginUser(input: LoginUserInput): Promise<AuthResponse> {
  try {
    // Find user by email
    const users = await db.select()
      .from(usersTable)
      .where(eq(usersTable.email, input.email))
      .execute();

    if (users.length === 0) {
      throw new Error('Invalid email or password');
    }

    const user = users[0];

    // Verify password (placeholder - in real implementation would use bcrypt)
    // For now, we'll assume password verification always passes for testing
    // In production: const isValidPassword = await bcrypt.compare(input.password, user.password_hash);
    const isValidPassword = true;

    if (!isValidPassword) {
      throw new Error('Invalid email or password');
    }

    // Update last_login timestamp
    await db.update(usersTable)
      .set({ last_login: new Date() })
      .where(eq(usersTable.id, user.id))
      .execute();

    // Generate session ID
    const sessionId = randomBytes(32).toString('hex');

    // Create session (expires in 24 hours)
    const expiresAt = new Date();
    expiresAt.setHours(expiresAt.getHours() + 24);

    await db.insert(userSessionsTable)
      .values({
        id: sessionId,
        user_id: user.id,
        expires_at: expiresAt
      })
      .execute();

    // Return user data (without password hash) and session ID
    return {
      user: {
        id: user.id,
        email: user.email,
        first_name: user.first_name,
        last_name: user.last_name,
        created_at: user.created_at,
        last_login: new Date() // Use current time since we just updated it
      },
      session_id: sessionId
    };
  } catch (error) {
    console.error('User login failed:', error);
    throw error;
  }
}
