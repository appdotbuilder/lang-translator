
import { db } from '../db';
import { translationsTable } from '../db/schema';
import { type Translation } from '../schema';
import { eq, desc } from 'drizzle-orm';

export async function getUserTranslations(userId: number): Promise<Translation[]> {
  try {
    const results = await db.select()
      .from(translationsTable)
      .where(eq(translationsTable.user_id, userId))
      .orderBy(desc(translationsTable.created_at))
      .execute();

    return results;
  } catch (error) {
    console.error('Failed to fetch user translations:', error);
    throw error;
  }
}
