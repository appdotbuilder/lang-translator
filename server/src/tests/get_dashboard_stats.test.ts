
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { usersTable, translationsTable } from '../db/schema';
import { getDashboardStats } from '../handlers/get_dashboard_stats';

describe('getDashboardStats', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should return zero stats for empty database', async () => {
    const stats = await getDashboardStats();

    expect(stats.total_users).toEqual(0);
    expect(stats.total_translations).toEqual(0);
    expect(stats.active_users_today).toEqual(0);
    expect(stats.translations_today).toEqual(0);
  });

  it('should count total users and translations correctly', async () => {
    const passwordHash = 'hashed_password_123';

    // Create test users
    const users = await db.insert(usersTable)
      .values([
        {
          email: 'user1@example.com',
          password_hash: passwordHash,
          first_name: 'John',
          last_name: 'Doe'
        },
        {
          email: 'user2@example.com',
          password_hash: passwordHash,
          first_name: 'Jane',
          last_name: 'Smith'
        }
      ])
      .returning()
      .execute();

    // Create test translations
    await db.insert(translationsTable)
      .values([
        {
          user_id: users[0].id,
          source_language: 'en',
          target_language: 'es',
          source_text: 'Hello',
          translated_text: 'Hola'
        },
        {
          user_id: users[1].id,
          source_language: 'fr',
          target_language: 'en',
          source_text: 'Bonjour',
          translated_text: 'Hello'
        },
        {
          user_id: users[0].id,
          source_language: 'en',
          target_language: 'de',
          source_text: 'Good morning',
          translated_text: 'Guten Morgen'
        }
      ])
      .execute();

    const stats = await getDashboardStats();

    expect(stats.total_users).toEqual(2);
    expect(stats.total_translations).toEqual(3);
  });

  it('should count active users today correctly', async () => {
    const passwordHash = 'hashed_password_123';
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    // Create users with different login times
    await db.insert(usersTable)
      .values([
        {
          email: 'active@example.com',
          password_hash: passwordHash,
          first_name: 'Active',
          last_name: 'User',
          last_login: today // Logged in today
        },
        {
          email: 'inactive@example.com',
          password_hash: passwordHash,
          first_name: 'Inactive',
          last_name: 'User',
          last_login: yesterday // Logged in yesterday
        },
        {
          email: 'never@example.com',
          password_hash: passwordHash,
          first_name: 'Never',
          last_name: 'User'
          // No last_login (null)
        }
      ])
      .execute();

    const stats = await getDashboardStats();

    expect(stats.total_users).toEqual(3);
    expect(stats.active_users_today).toEqual(1);
  });

  it('should count translations made today correctly', async () => {
    const passwordHash = 'hashed_password_123';

    // Create test user
    const users = await db.insert(usersTable)
      .values({
        email: 'user@example.com',
        password_hash: passwordHash,
        first_name: 'Test',
        last_name: 'User'
      })
      .returning()
      .execute();

    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    // Create translations with different creation times
    await db.insert(translationsTable)
      .values([
        {
          user_id: users[0].id,
          source_language: 'en',
          target_language: 'es',
          source_text: 'Today 1',
          translated_text: 'Hoy 1',
          created_at: today
        },
        {
          user_id: users[0].id,
          source_language: 'en',
          target_language: 'es',
          source_text: 'Today 2',
          translated_text: 'Hoy 2',
          created_at: today
        },
        {
          user_id: users[0].id,
          source_language: 'en',
          target_language: 'es',
          source_text: 'Yesterday',
          translated_text: 'Ayer',
          created_at: yesterday
        }
      ])
      .execute();

    const stats = await getDashboardStats();

    expect(stats.total_translations).toEqual(3);
    expect(stats.translations_today).toEqual(2);
  });

  it('should handle mixed scenarios correctly', async () => {
    const passwordHash = 'hashed_password_123';
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    // Create mixed scenario with users and translations
    const users = await db.insert(usersTable)
      .values([
        {
          email: 'active1@example.com',
          password_hash: passwordHash,
          first_name: 'Active1',
          last_name: 'User',
          last_login: today
        },
        {
          email: 'active2@example.com',
          password_hash: passwordHash,
          first_name: 'Active2',
          last_name: 'User',
          last_login: today
        },
        {
          email: 'inactive@example.com',
          password_hash: passwordHash,
          first_name: 'Inactive',
          last_name: 'User',
          last_login: yesterday
        }
      ])
      .returning()
      .execute();

    // Create translations - some today, some yesterday
    await db.insert(translationsTable)
      .values([
        {
          user_id: users[0].id,
          source_language: 'en',
          target_language: 'es',
          source_text: 'Hello today',
          translated_text: 'Hola hoy',
          created_at: today
        },
        {
          user_id: users[1].id,
          source_language: 'en',
          target_language: 'fr',
          source_text: 'Good morning today',
          translated_text: 'Bonjour aujourd\'hui',
          created_at: today
        },
        {
          user_id: users[2].id,
          source_language: 'en',
          target_language: 'de',
          source_text: 'Yesterday text',
          translated_text: 'Gestern Text',
          created_at: yesterday
        }
      ])
      .execute();

    const stats = await getDashboardStats();

    expect(stats.total_users).toEqual(3);
    expect(stats.total_translations).toEqual(3);
    expect(stats.active_users_today).toEqual(2);
    expect(stats.translations_today).toEqual(2);
  });
});
