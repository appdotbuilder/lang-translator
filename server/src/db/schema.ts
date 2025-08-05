
import { serial, text, pgTable, timestamp, integer, varchar } from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';

export const usersTable = pgTable('users', {
  id: serial('id').primaryKey(),
  email: varchar('email', { length: 255 }).notNull().unique(),
  password_hash: text('password_hash').notNull(),
  first_name: varchar('first_name', { length: 100 }).notNull(),
  last_name: varchar('last_name', { length: 100 }).notNull(),
  created_at: timestamp('created_at').defaultNow().notNull(),
  last_login: timestamp('last_login')
});

export const translationsTable = pgTable('translations', {
  id: serial('id').primaryKey(),
  user_id: integer('user_id').notNull().references(() => usersTable.id),
  source_language: varchar('source_language', { length: 10 }).notNull(),
  target_language: varchar('target_language', { length: 10 }).notNull(),
  source_text: text('source_text').notNull(),
  translated_text: text('translated_text').notNull(),
  created_at: timestamp('created_at').defaultNow().notNull()
});

export const languagesTable = pgTable('languages', {
  code: varchar('code', { length: 10 }).primaryKey(),
  name: varchar('name', { length: 100 }).notNull(),
  native_name: varchar('native_name', { length: 100 }).notNull()
});

export const userSessionsTable = pgTable('user_sessions', {
  id: varchar('id', { length: 255 }).primaryKey(),
  user_id: integer('user_id').notNull().references(() => usersTable.id),
  expires_at: timestamp('expires_at').notNull(),
  created_at: timestamp('created_at').defaultNow().notNull()
});

// Relations
export const usersRelations = relations(usersTable, ({ many }) => ({
  translations: many(translationsTable),
  sessions: many(userSessionsTable)
}));

export const translationsRelations = relations(translationsTable, ({ one }) => ({
  user: one(usersTable, {
    fields: [translationsTable.user_id],
    references: [usersTable.id]
  })
}));

export const userSessionsRelations = relations(userSessionsTable, ({ one }) => ({
  user: one(usersTable, {
    fields: [userSessionsTable.user_id],
    references: [usersTable.id]
  })
}));

// TypeScript types for the table schemas
export type User = typeof usersTable.$inferSelect;
export type NewUser = typeof usersTable.$inferInsert;
export type Translation = typeof translationsTable.$inferSelect;
export type NewTranslation = typeof translationsTable.$inferInsert;
export type Language = typeof languagesTable.$inferSelect;
export type NewLanguage = typeof languagesTable.$inferInsert;
export type UserSession = typeof userSessionsTable.$inferSelect;
export type NewUserSession = typeof userSessionsTable.$inferInsert;

// Export all tables and relations for proper query building
export const tables = {
  users: usersTable,
  translations: translationsTable,
  languages: languagesTable,
  userSessions: userSessionsTable
};
