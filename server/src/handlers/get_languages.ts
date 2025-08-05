
import { db } from '../db';
import { languagesTable } from '../db/schema';
import { asc } from 'drizzle-orm';
import { type Language } from '../schema';

export async function getLanguages(): Promise<Language[]> {
  try {
    const results = await db.select()
      .from(languagesTable)
      .orderBy(asc(languagesTable.name))
      .execute();

    return results;
  } catch (error) {
    console.error('Failed to fetch languages:', error);
    throw error;
  }
}
