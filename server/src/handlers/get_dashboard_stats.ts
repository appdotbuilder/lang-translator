
import { db } from '../db';
import { usersTable, translationsTable } from '../db/schema';
import { type DashboardStats } from '../schema';
import { count, gte } from 'drizzle-orm';

export async function getDashboardStats(): Promise<DashboardStats> {
  try {
    // Get start of today for date filtering
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // Count total users
    const totalUsersResult = await db.select({ count: count() })
      .from(usersTable)
      .execute();
    const total_users = totalUsersResult[0].count;

    // Count total translations
    const totalTranslationsResult = await db.select({ count: count() })
      .from(translationsTable)
      .execute();
    const total_translations = totalTranslationsResult[0].count;

    // Count active users today (users who logged in today)
    const activeUsersTodayResult = await db.select({ count: count() })
      .from(usersTable)
      .where(gte(usersTable.last_login, today))
      .execute();
    const active_users_today = activeUsersTodayResult[0].count;

    // Count translations made today
    const translationsTodayResult = await db.select({ count: count() })
      .from(translationsTable)
      .where(gte(translationsTable.created_at, today))
      .execute();
    const translations_today = translationsTodayResult[0].count;

    return {
      total_users,
      total_translations,
      active_users_today,
      translations_today
    };
  } catch (error) {
    console.error('Dashboard stats retrieval failed:', error);
    throw error;
  }
}
