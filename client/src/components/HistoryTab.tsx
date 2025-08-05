
import { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Copy, ArrowRight } from 'lucide-react';
import { trpc } from '@/utils/trpc';
import { toast } from 'sonner';
import type { Translation, Language } from '../../../server/src/schema';

interface HistoryTabProps {
  userId: number;
}

// eslint-disable-next-line @typescript-eslint/no-unused-vars
export function HistoryTab(props: HistoryTabProps) {
  const [translations, setTranslations] = useState<Translation[]>([]);
  const [languages, setLanguages] = useState<Language[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const loadData = useCallback(async () => {
    setIsLoading(true);
    try {
      const [translationsResult, languagesResult] = await Promise.all([
        trpc.getUserTranslations.query(),
        trpc.getLanguages.query()
      ]);
      
      setTranslations(translationsResult);
      setLanguages(languagesResult);
    } catch {
      toast.error('Failed to load translation history');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const getLanguageName = (code: string) => {
    const language = languages.find((lang: Language) => lang.code === code);
    return language ? language.name : code.toUpperCase();
  };

  const handleCopy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      toast.success('Copied to clipboard!');
    } catch {
      toast.error('Failed to copy to clipboard');
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="text-center">
        <h2 className="text-3xl font-bold text-gray-900 mb-2">Translation History</h2>
        <p className="text-gray-600">View your past translations and reuse them</p>
      </div>

      {translations.length === 0 ? (
        <Card>
          <CardContent className="text-center py-12">
            <div className="text-gray-500">
              <p className="text-lg mb-2">No translations yet</p>
              <p>Start translating to see your history here</p>
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-sm text-gray-600">
              {translations.length} translation{translations.length !== 1 ? 's' : ''} found
            </p>
          </div>

          <div className="grid gap-4">
            {translations.map((translation: Translation) => (
              <Card key={translation.id} className="hover:shadow-md transition-shadow">
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      <Badge variant="outline">
                        {getLanguageName(translation.source_language)}
                      </Badge>
                      <ArrowRight className="h-4 w-4 text-gray-400" />
                      <Badge variant="outline">
                        {getLanguageName(translation.target_language)}
                      </Badge>
                    </div>
                    <span className="text-xs text-gray-500">
                      {translation.created_at.toLocaleDateString()} at{' '}
                      {translation.created_at.toLocaleTimeString([], { 
                        hour: '2-digit', 
                        minute: '2-digit' 
                      })}
                    </span>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="grid gap-4 md:grid-cols-2">
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <h4 className="text-sm font-medium text-gray-700">Original</h4>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleCopy(translation.source_text)}
                          className="h-6 w-6 p-0"
                        >
                          <Copy className="h-3 w-3" />
                        </Button>
                      </div>
                      <p className="text-sm text-gray-900 bg-gray-50 p-3 rounded-md">
                        {translation.source_text}
                      </p>
                    </div>
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <h4 className="text-sm font-medium text-gray-700">Translation</h4>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleCopy(translation.translated_text)}
                          className="h-6 w-6 p-0"
                        >
                          <Copy className="h-3 w-3" />
                        </Button>
                      </div>
                      <p className="text-sm text-gray-900 bg-indigo-50 p-3 rounded-md">
                        {translation.translated_text}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
