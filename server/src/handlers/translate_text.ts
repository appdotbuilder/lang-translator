
import { db } from '../db';
import { translationsTable, languagesTable } from '../db/schema';
import { type TranslateTextInput, type Translation } from '../schema';
import { eq } from 'drizzle-orm';

// Mock translation service - in real implementation this would call Google Translate, DeepL, etc.
const mockTranslationService = async (
  sourceText: string,
  sourceLang: string,
  targetLang: string
): Promise<string> => {
  // Simple mock that reverses the text and adds language indicators
  const reversed = sourceText.split('').reverse().join('');
  return `[${sourceLang}->${targetLang}] ${reversed}`;
};

export async function translateText(input: TranslateTextInput, userId: number): Promise<Translation> {
  try {
    // Validate that source and target languages are supported
    const sourceLanguage = await db.select()
      .from(languagesTable)
      .where(eq(languagesTable.code, input.source_language))
      .execute();

    if (sourceLanguage.length === 0) {
      throw new Error(`Source language '${input.source_language}' is not supported`);
    }

    const targetLanguage = await db.select()
      .from(languagesTable)
      .where(eq(languagesTable.code, input.target_language))
      .execute();

    if (targetLanguage.length === 0) {
      throw new Error(`Target language '${input.target_language}' is not supported`);
    }

    // Call translation service
    const translatedText = await mockTranslationService(
      input.source_text,
      input.source_language,
      input.target_language
    );

    // Store translation in database
    const result = await db.insert(translationsTable)
      .values({
        user_id: userId,
        source_language: input.source_language,
        target_language: input.target_language,
        source_text: input.source_text,
        translated_text: translatedText
      })
      .returning()
      .execute();

    return result[0];
  } catch (error) {
    console.error('Translation failed:', error);
    throw error;
  }
}
