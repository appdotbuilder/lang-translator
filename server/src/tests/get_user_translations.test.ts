
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { usersTable, translationsTable } from '../db/schema';
import { getUserTranslations } from '../handlers/get_user_translations';
import { eq } from 'drizzle-orm';

describe('getUserTranslations', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should return translations for a specific user', async () => {
    // Create test user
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

    // Create test translations
    await db.insert(translationsTable)
      .values([
        {
          user_id: userId,
          source_language: 'en',
          target_language: 'es',
          source_text: 'Hello world',
          translated_text: 'Hola mundo'
        },
        {
          user_id: userId,
          source_language: 'en',
          target_language: 'fr',
          source_text: 'Good morning',
          translated_text: 'Bonjour'
        }
      ])
      .execute();

    const translations = await getUserTranslations(userId);

    expect(translations).toHaveLength(2);
    expect(translations[0].user_id).toBe(userId);
    expect(translations[1].user_id).toBe(userId);
    expect(translations[0].source_text).toBeDefined();
    expect(translations[0].translated_text).toBeDefined();
    expect(translations[0].created_at).toBeInstanceOf(Date);
  });

  it('should return empty array for user with no translations', async () => {
    // Create test user without translations
    const userResult = await db.insert(usersTable)
      .values({
        email: 'empty@example.com',
        password_hash: 'hashed_password',
        first_name: 'Empty',
        last_name: 'User'
      })
      .returning()
      .execute();

    const userId = userResult[0].id;

    const translations = await getUserTranslations(userId);

    expect(translations).toHaveLength(0);
  });

  it('should return translations ordered by creation date (most recent first)', async () => {
    // Create test user
    const userResult = await db.insert(usersTable)
      .values({
        email: 'order@example.com',
        password_hash: 'hashed_password',
        first_name: 'Order',
        last_name: 'User'
      })
      .returning()
      .execute();

    const userId = userResult[0].id;

    // Create translations with slight delay to ensure different timestamps
    const firstTranslation = await db.insert(translationsTable)
      .values({
        user_id: userId,
        source_language: 'en',
        target_language: 'es',
        source_text: 'First translation',
        translated_text: 'Primera traducción'
      })
      .returning()
      .execute();

    // Small delay to ensure different timestamps
    await new Promise(resolve => setTimeout(resolve, 10));

    const secondTranslation = await db.insert(translationsTable)
      .values({
        user_id: userId,
        source_language: 'en',
        target_language: 'fr',
        source_text: 'Second translation',
        translated_text: 'Deuxième traduction'
      })
      .returning()
      .execute();

    const translations = await getUserTranslations(userId);

    expect(translations).toHaveLength(2);
    // Most recent should be first
    expect(translations[0].created_at >= translations[1].created_at).toBe(true);
    expect(translations[0].source_text).toBe('Second translation');
    expect(translations[1].source_text).toBe('First translation');
  });

  it('should only return translations for the specified user', async () => {
    // Create two test users
    const user1Result = await db.insert(usersTable)
      .values({
        email: 'user1@example.com',
        password_hash: 'hashed_password',
        first_name: 'User',
        last_name: 'One'
      })
      .returning()
      .execute();

    const user2Result = await db.insert(usersTable)
      .values({
        email: 'user2@example.com',
        password_hash: 'hashed_password',
        first_name: 'User',
        last_name: 'Two'
      })
      .returning()
      .execute();

    const user1Id = user1Result[0].id;
    const user2Id = user2Result[0].id;

    // Create translations for both users
    await db.insert(translationsTable)
      .values([
        {
          user_id: user1Id,
          source_language: 'en',
          target_language: 'es',
          source_text: 'User 1 translation',
          translated_text: 'Traducción usuario 1'
        },
        {
          user_id: user2Id,
          source_language: 'en',
          target_language: 'fr',
          source_text: 'User 2 translation',
          translated_text: 'Traduction utilisateur 2'
        }
      ])
      .execute();

    const user1Translations = await getUserTranslations(user1Id);
    const user2Translations = await getUserTranslations(user2Id);

    expect(user1Translations).toHaveLength(1);
    expect(user2Translations).toHaveLength(1);
    expect(user1Translations[0].source_text).toBe('User 1 translation');
    expect(user2Translations[0].source_text).toBe('User 2 translation');
    expect(user1Translations[0].user_id).toBe(user1Id);
    expect(user2Translations[0].user_id).toBe(user2Id);
  });
});
