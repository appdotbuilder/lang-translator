
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { LogOut, Languages, BarChart3, History } from 'lucide-react';
import type { AuthResponse } from '../../../server/src/schema';
import { TranslatorTab } from '@/components/TranslatorTab';
import { HistoryTab } from '@/components/HistoryTab';
import { DashboardTab } from '@/components/DashboardTab';

// Extract the user type from AuthResponse to match what the API actually returns
type AuthenticatedUser = AuthResponse['user'];

interface TranslationAppProps {
  user: AuthenticatedUser;
  onLogout: () => void;
}

export function TranslationApp({ user, onLogout }: TranslationAppProps) {
  const [activeTab, setActiveTab] = useState('translate');

  const getUserInitials = (user: AuthenticatedUser) => {
    return `${user.first_name.charAt(0)}${user.last_name.charAt(0)}`.toUpperCase();
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center space-x-4">
              <h1 className="text-2xl font-bold text-gray-900">🌐 TransLingo</h1>
              <Badge variant="secondary" className="hidden sm:inline-flex">
                Professional
              </Badge>
            </div>
            
            <div className="flex items-center space-x-4">
              <div className="text-right hidden sm:block">
                <p className="text-sm font-medium text-gray-900">
                  {user.first_name} {user.last_name}
                </p>
                <p className="text-xs text-gray-500">{user.email}</p>
              </div>
              <Avatar>
                <AvatarFallback className="bg-indigo-100 text-indigo-700">
                  {getUserInitials(user)}
                </AvatarFallback>
              </Avatar>
              <Button
                variant="ghost"
                size="sm"
                onClick={onLogout}
                className="text-gray-500 hover:text-gray-700"
              >
                <LogOut className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList className="grid w-full grid-cols-3 bg-white shadow-sm">
            <TabsTrigger value="translate" className="flex items-center space-x-2">
              <Languages className="h-4 w-4" />
              <span>Translate</span>
            </TabsTrigger>
            <TabsTrigger value="history" className="flex items-center space-x-2">
              <History className="h-4 w-4" />
              <span>History</span>
            </TabsTrigger>
            <TabsTrigger value="dashboard" className="flex items-center space-x-2">
              <BarChart3 className="h-4 w-4" />
              <span>Dashboard</span>
            </TabsTrigger>
          </TabsList>

          <TabsContent value="translate">
            <TranslatorTab userId={user.id} />
          </TabsContent>

          <TabsContent value="history">
            <HistoryTab userId={user.id} />
          </TabsContent>

          <TabsContent value="dashboard">
            <DashboardTab />
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}
