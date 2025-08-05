
import { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Users, Languages, TrendingUp, Clock } from 'lucide-react';
import { trpc } from '@/utils/trpc';
import { toast } from 'sonner';
import type { DashboardStats } from '../../../server/src/schema';

export function DashboardTab() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const loadStats = useCallback(async () => {
    setIsLoading(true);
    try {
      const result = await trpc.getDashboardStats.query();
      setStats(result);
    } catch (error) {
      console.error('Failed to load dashboard stats:', error);
      toast.error('Failed to load dashboard statistics');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadStats();
  }, [loadStats]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
      </div>
    );
  }

  if (!stats) {
    return (
      <Card>
        <CardContent className="text-center py-12">
          <p className="text-gray-500">Failed to load dashboard statistics</p>
        </CardContent>
      </Card>
    );
  }

  const statsCards = [
    {
      title: 'Total Users',
      value: stats.total_users.toLocaleString(),
      description: 'Registered on the platform',
      icon: Users,
      color: 'text-blue-600',
      bgColor: 'bg-blue-50'
    },
    {
      title: 'Total Translations',
      value: stats.total_translations.toLocaleString(),
      description: 'Completed translations',
      icon: Languages,
      color: 'text-indigo-600',
      bgColor: 'bg-indigo-50'
    },
    {
      title: 'Active Today',
      value: stats.active_users_today.toLocaleString(),
      description: 'Users active today',
      icon: TrendingUp,
      color: 'text-green-600',
      bgColor: 'bg-green-50'
    },
    {
      title: 'Translations Today',
      value: stats.translations_today.toLocaleString(),
      description: 'Completed today',
      icon: Clock,
      color: 'text-purple-600',
      bgColor: 'bg-purple-50'
    }
  ];

  return (
    <div className="space-y-6">
      <div className="text-center">
        <h2 className="text-3xl font-bold text-gray-900 mb-2">Platform Dashboard</h2>
        <p className="text-gray-600">Overview of platform usage and statistics</p>
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
        {statsCards.map((stat, index) => {
          const IconComponent = stat.icon;
          return (
            <Card key={index} className="hover:shadow-md transition-shadow">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-gray-600">
                  {stat.title}
                </CardTitle>
                <div className={`${stat.bgColor} p-2 rounded-lg`}>
                  <IconComponent className={`h-4 w-4 ${stat.color}`} />
                </div>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-gray-900 mb-1">
                  {stat.value}
                </div>
                <p className="text-xs text-gray-500">
                  {stat.description}
                </p>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <TrendingUp className="h-5 w-5 text-green-600" />
              <span>Platform Activity</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-600">Daily Translation Rate</span>
              <Badge variant="secondary">
                {stats.total_translations > 0 
                  ? Math.round((stats.translations_today / Math.max(stats.total_translations, 1)) * 100)
                  : 0}% of total
              </Badge>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-600">User Engagement</span>
              <Badge variant="secondary">
                {stats.total_users > 0 
                  ? Math.round((stats.active_users_today / Math.max(stats.total_users, 1)) * 100)
                  : 0}% active today
              </Badge>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-600">Average per User</span>
              <Badge variant="secondary">
                {stats.total_users > 0 
                  ? Math.round(stats.total_translations / stats.total_users)
                  : 0} translations
              </Badge>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <Languages className="h-5 w-5 text-indigo-600" />
              <span>Service Information</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="text-center py-6">
              <div className="text-6xl mb-4">🌐</div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">
                Professional Translation Platform
              </h3>
              <p className="text-sm text-gray-600 mb-4">
                Providing accurate translations between multiple languages with enterprise-grade reliability.
              </p>
              <div className="flex justify-center space-x-2">
                <Badge>Multi-language Support</Badge>
                <Badge>Real-time Translation</Badge>
                <Badge>Secure & Private</Badge>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="text-center text-xs text-gray-400 pt-4">
        <p>Statistics updated in real-time • Last updated: {new Date().toLocaleString()}</p>
      </div>
    </div>
  );
}
