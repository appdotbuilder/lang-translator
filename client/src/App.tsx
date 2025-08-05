
import { useState, useEffect, useCallback } from 'react';
import { trpc } from '@/utils/trpc';
import type { AuthResponse } from '../../server/src/schema';
import { AuthPage } from '@/components/AuthPage';
import { TranslationApp } from '@/components/TranslationApp';
import { Toaster } from '@/components/ui/sonner';
import { toast } from 'sonner';

// Extract the user type from AuthResponse to match what the API actually returns
type AuthenticatedUser = AuthResponse['user'];

function App() {
  const [user, setUser] = useState<AuthenticatedUser | null>(null);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Check for existing session on app load
  useEffect(() => {
    const storedSessionId = localStorage.getItem('sessionId');
    if (storedSessionId) {
      validateStoredSession(storedSessionId);
    } else {
      setIsLoading(false);
    }
  }, []);

  const validateStoredSession = async (sessionId: string) => {
    try {
      const user = await trpc.validateSession.query(sessionId);
      if (user) {
        setUser(user);
        setSessionId(sessionId);
      } else {
        localStorage.removeItem('sessionId');
      }
    } catch (error) {
      console.error('Session validation failed:', error);
      localStorage.removeItem('sessionId');
    } finally {
      setIsLoading(false);
    }
  };

  const handleLogin = useCallback((authResponse: AuthResponse) => {
    setUser(authResponse.user);
    setSessionId(authResponse.session_id);
    localStorage.setItem('sessionId', authResponse.session_id);
    toast.success(`Welcome back, ${authResponse.user.first_name}!`);
  }, []);

  const handleLogout = useCallback(async () => {
    if (sessionId) {
      try {
        await trpc.logout.mutate();
      } catch (error) {
        console.error('Logout error:', error);
      }
    }
    
    setUser(null);
    setSessionId(null);
    localStorage.removeItem('sessionId');
    toast.success('Logged out successfully');
  }, [sessionId]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
      </div>
    );
  }

  return (
    <>
      {user ? (
        <TranslationApp user={user} onLogout={handleLogout} />
      ) : (
        <AuthPage onLogin={handleLogin} />
      )}
      <Toaster position="top-right" />
    </>
  );
}

export default App;
