
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { usersTable, languagesTable, translationsTable } from '../db/schema';
import { type TranslateTextInput } from '../schema';
import { translateText } from '../handlers/translate_text';
import { eq } from 'drizzle-orm';

// Test input
const testInput: TranslateTextInput = {
  source_language: 'en',
  target_language: 'es',
  source_text: 'Hello world'
};

describe('translateText', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should translate text and store in database', async () => {
    // Create test user
    const userResult = await db.insert(usersTable)
      .values({
        email: 'test@example.com',
        password_hash: 'hashedpassword',
        first_name: 'Test',
        last_name: 'User'
      })
      .returning()
      .execute();
    
    const userId = userResult[0].id;

    // Create supported languages
    await db.insert(languagesTable)
      .values([
        { code: 'en', name: 'English', native_name: 'English' },
        { code: 'es', name: 'Spanish', native_name: 'Español' }
      ])
      .execute();

    const result = await translateText(testInput, userId);

    // Verify translation result
    expect(result.user_id).toEqual(userId);
    expect(result.source_language).toEqual('en');
    expect(result.target_language).toEqual('es');
    expect(result.source_text).toEqual('Hello world');
    expect(result.translated_text).toContain('[en->es]');
    expect(result.id).toBeDefined();
    expect(result.created_at).toBeInstanceOf(Date);
  });

  it('should save translation to database', async () => {
    // Create test user
    const userResult = await db.insert(usersTable)
      .values({
        email: 'test@example.com',
        password_hash: 'hashedpassword',
        first_name: 'Test',
        last_name: 'User'
      })
      .returning()
      .execute();
    
    const userId = userResult[0].id;

    // Create supported languages
    await db.insert(languagesTable)
      .values([
        { code: 'en', name: 'English', native_name: 'English' },
        { code: 'es', name: 'Spanish', native_name: 'Español' }
      ])
      .execute();

    const result = await translateText(testInput, userId);

    // Query database to verify storage
    const translations = await db.select()
      .from(translationsTable)
      .where(eq(translationsTable.id, result.id))
      .execute();

    expect(translations).toHaveLength(1);
    expect(translations[0].user_id).toEqual(userId);
    expect(translations[0].source_language).toEqual('en');
    expect(translations[0].target_language).toEqual('es');
    expect(translations[0].source_text).toEqual('Hello world');
    expect(translations[0].translated_text).toContain('[en->es]');
    expect(translations[0].created_at).toBeInstanceOf(Date);
  });

  it('should throw error for unsupported source language', async () => {
    // Create test user
    const userResult = await db.insert(usersTable)
      .values({
        email: 'test@example.com',
        password_hash: 'hashedpassword',
        first_name: 'Test',
        last_name: 'User'
      })
      .returning()
      .execute();
    
    const userId = userResult[0].id;

    // Create only target language (missing source language)
    await db.insert(languagesTable)
      .values([
        { code: 'es', name: 'Spanish', native_name: 'Español' }
      ])
      .execute();

    const invalidInput: TranslateTextInput = {
      source_language: 'fr', // Unsupported language
      target_language: 'es',
      source_text: 'Bonjour'
    };

    await expect(translateText(invalidInput, userId))
      .rejects.toThrow(/source language.*not supported/i);
  });

  it('should throw error for unsupported target language', async () => {
    // Create test user
    const userResult = await db.insert(usersTable)
      .values({
        email: 'test@example.com',
        password_hash: 'hashedpassword',
        first_name: 'Test',
        last_name: 'User'
      })
      .returning()
      .execute();
    
    const userId = userResult[0].id;

    // Create only source language (missing target language)
    await db.insert(languagesTable)
      .values([
        { code: 'en', name: 'English', native_name: 'English' }
      ])
      .execute();

    const invalidInput: TranslateTextInput = {
      source_language: 'en',
      target_language: 'fr', // Unsupported language
      source_text: 'Hello'
    };

    await expect(translateText(invalidInput, userId))
      .rejects.toThrow(/target language.*not supported/i);
  });

  it('should handle different text inputs correctly', async () => {
    // Create test user
    const userResult = await db.insert(usersTable)
      .values({
        email: 'test@example.com',
        password_hash: 'hashedpassword',
        first_name: 'Test',
        last_name: 'User'
      })
      .returning()
      .execute();
    
    const userId = userResult[0].id;

    // Create supported languages
    await db.insert(languagesTable)
      .values([
        { code: 'en', name: 'English', native_name: 'English' },
        { code: 'de', name: 'German', native_name: 'Deutsch' }
      ])
      .execute();

    const longTextInput: TranslateTextInput = {
      source_language: 'en',
      target_language: 'de',
      source_text: 'This is a longer text that should be translated properly.'
    };

    const result = await translateText(longTextInput, userId);

    expect(result.source_text).toEqual(longTextInput.source_text);
    expect(result.translated_text).toContain('[en->de]');
    expect(result.translated_text).toContain('.ylreporp detalsnart eb dluohs taht txet regnol a si sihT');
  });
});
