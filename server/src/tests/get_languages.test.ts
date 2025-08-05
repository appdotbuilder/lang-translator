
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { languagesTable } from '../db/schema';
import { getLanguages } from '../handlers/get_languages';

describe('getLanguages', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should return empty array when no languages exist', async () => {
    const result = await getLanguages();
    expect(result).toEqual([]);
  });

  it('should return all languages sorted by name', async () => {
    // Insert test languages
    await db.insert(languagesTable).values([
      { code: 'es', name: 'Spanish', native_name: 'Español' },
      { code: 'en', name: 'English', native_name: 'English' },
      { code: 'fr', name: 'French', native_name: 'Français' },
      { code: 'de', name: 'German', native_name: 'Deutsch' }
    ]).execute();

    const result = await getLanguages();

    expect(result).toHaveLength(4);
    
    // Verify sorting by name (alphabetical order)
    expect(result[0].name).toEqual('English');
    expect(result[1].name).toEqual('French');
    expect(result[2].name).toEqual('German');
    expect(result[3].name).toEqual('Spanish');

    // Verify all fields are present
    result.forEach(language => {
      expect(language.code).toBeDefined();
      expect(language.name).toBeDefined();
      expect(language.native_name).toBeDefined();
    });
  });

  it('should return languages with correct structure', async () => {
    // Insert single test language
    await db.insert(languagesTable).values({
      code: 'ja',
      name: 'Japanese',
      native_name: '日本語'
    }).execute();

    const result = await getLanguages();

    expect(result).toHaveLength(1);
    expect(result[0]).toEqual({
      code: 'ja',
      name: 'Japanese',
      native_name: '日本語'
    });
  });

  it('should handle single language correctly', async () => {
    await db.insert(languagesTable).values({
      code: 'pt',
      name: 'Portuguese',
      native_name: 'Português'
    }).execute();

    const result = await getLanguages();

    expect(result).toHaveLength(1);
    expect(result[0].code).toEqual('pt');
    expect(result[0].name).toEqual('Portuguese');
    expect(result[0].native_name).toEqual('Português');
  });
});
