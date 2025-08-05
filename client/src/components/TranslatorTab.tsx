
import { useState, useEffect, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Copy, ArrowLeftRight } from 'lucide-react';
import { trpc } from '@/utils/trpc';
import { toast } from 'sonner';
import type { Language, TranslateTextInput } from '../../../server/src/schema';

interface TranslatorTabProps {
  userId: number;
}

// eslint-disable-next-line @typescript-eslint/no-unused-vars
export function TranslatorTab(props: TranslatorTabProps) {
  const [languages, setLanguages] = useState<Language[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [sourceText, setSourceText] = useState('');
  const [translatedText, setTranslatedText] = useState('');
  const [sourceLanguage, setSourceLanguage] = useState('en');
  const [targetLanguage, setTargetLanguage] = useState('es');

  const loadLanguages = useCallback(async () => {
    try {
      const result = await trpc.getLanguages.query();
      setLanguages(result);
    } catch {
      toast.error('Failed to load languages');
    }
  }, []);

  useEffect(() => {
    loadLanguages();
  }, [loadLanguages]);

  const handleTranslate = async () => {
    if (!sourceText.trim()) {
      toast.error('Please enter text to translate');
      return;
    }

    if (sourceLanguage === targetLanguage) {
      toast.error('Source and target languages must be different');
      return;
    }

    setIsLoading(true);
    try {
      const input: TranslateTextInput = {
        source_language: sourceLanguage,
        target_language: targetLanguage,
        source_text: sourceText.trim()
      };
      
      const result = await trpc.translate.mutate(input);
      setTranslatedText(result.translated_text);
      toast.success('Translation completed!');
    } catch {
      toast.error('Translation failed. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSwapLanguages = () => {
    const newSource = targetLanguage;
    const newTarget = sourceLanguage;
    setSourceLanguage(newSource);
    setTargetLanguage(newTarget);
    
    // Swap texts if both exist
    if (sourceText && translatedText) {
      setSourceText(translatedText);
      setTranslatedText(sourceText);
    }
  };

  const handleCopyResult = async () => {
    if (translatedText) {
      try {
        await navigator.clipboard.writeText(translatedText);
        toast.success('Translation copied to clipboard!');
      } catch {
        toast.error('Failed to copy to clipboard');
      }
    }
  };

  const getLanguageName = (code: string) => {
    const language = languages.find((lang: Language) => lang.code === code);
    return language ? `${language.name} (${language.native_name})` : code;
  };

  return (
    <div className="space-y-6">
      <div className="text-center">
        <h2 className="text-3xl font-bold text-gray-900 mb-2">Professional Translation</h2>
        <p className="text-gray-600">Translate text between multiple languages with precision</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Source Text Card */}
        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-lg">From</CardTitle>
              <Badge variant="outline">{languages.length} languages available</Badge>
            </div>
            <Select value={sourceLanguage} onValueChange={setSourceLanguage}>
              <SelectTrigger>
                <SelectValue placeholder="Select source language" />
              </SelectTrigger>
              <SelectContent>
                {languages.map((language: Language) => (
                  <SelectItem key={language.code} value={language.code}>
                    {language.name} ({language.native_name})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </CardHeader>
          <CardContent>
            <Textarea
              placeholder="Enter text to translate..."
              value={sourceText}
              onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => setSourceText(e.target.value)}
              className="min-h-[200px] resize-none"
              maxLength={5000}
            />
            <div className="flex justify-between items-center mt-2">
              <span className="text-xs text-gray-500">
                {sourceText.length}/5000 characters
              </span>
              <div className="flex space-x-2">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleSwapLanguages}
                  className="text-gray-500 hover:text-gray-700"
                >
                  <ArrowLeftRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Target Text Card */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-lg">To</CardTitle>
            <Select value={targetLanguage} onValueChange={setTargetLanguage}>
              <SelectTrigger>
                <SelectValue placeholder="Select target language" />
              </SelectTrigger>
              <SelectContent>
                {languages.map((language: Language) => (
                  <SelectItem key={language.code} value={language.code}>
                    {language.name} ({language.native_name})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </CardHeader>
          <CardContent>
            <Textarea
              placeholder="Translation will appear here..."
              value={translatedText}
              readOnly
              className="min-h-[200px] resize-none bg-gray-50"
            />
            <div className="flex justify-between items-center mt-2">
              <span className="text-xs text-gray-500">
                {translatedText.length} characters
              </span>
              {translatedText && (
                <div className="flex space-x-2">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={handleCopyResult}
                    className="text-gray-500 hover:text-gray-700"
                  >
                    <Copy className="h-4 w-4" />
                  </Button>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Translation Controls */}
      <div className="flex justify-center">
        <Button
          onClick={handleTranslate}
          disabled={isLoading || !sourceText.trim()}
          className="px-8 py-3 text-lg"
          size="lg"
        >
          {isLoading ? 'Translating...' : 'Translate'}
        </Button>
      </div>

      {/* Language Information */}
      <div className="text-center text-sm text-gray-500">
        <p>
          Translating from <strong>{getLanguageName(sourceLanguage)}</strong> to{' '}
          <strong>{getLanguageName(targetLanguage)}</strong>
        </p>
      </div>
    </div>
  );
}
