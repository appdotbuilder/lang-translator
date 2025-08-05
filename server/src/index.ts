
import { initTRPC, TRPCError } from '@trpc/server';
import { createHTTPServer } from '@trpc/server/adapters/standalone';
import 'dotenv/config';
import cors from 'cors';
import superjson from 'superjson';
import { z } from 'zod';

// Import schemas
import {
  registerUserInputSchema,
  loginUserInputSchema,
  translateTextInputSchema
} from './schema';

// Import handlers
import { registerUser } from './handlers/register_user';
import { loginUser } from './handlers/login_user';
import { translateText } from './handlers/translate_text';
import { getLanguages } from './handlers/get_languages';
import { getUserTranslations } from './handlers/get_user_translations';
import { getDashboardStats } from './handlers/get_dashboard_stats';
import { validateSession } from './handlers/validate_session';
import { logoutUser } from './handlers/logout_user';

const t = initTRPC.context<{ sessionId?: string }>().create({
  transformer: superjson,
});

const publicProcedure = t.procedure;
const protectedProcedure = t.procedure.use(async ({ ctx, next }) => {
  if (!ctx.sessionId) {
    throw new TRPCError({ code: 'UNAUTHORIZED' });
  }
  
  const user = await validateSession(ctx.sessionId);
  if (!user) {
    throw new TRPCError({ code: 'UNAUTHORIZED' });
  }
  
  return next({
    ctx: {
      ...ctx,
      user,
    },
  });
});

const router = t.router;

const appRouter = router({
  // Health check
  healthcheck: publicProcedure.query(() => {
    return { status: 'ok', timestamp: new Date().toISOString() };
  }),

  // Authentication routes
  register: publicProcedure
    .input(registerUserInputSchema)
    .mutation(({ input }) => registerUser(input)),

  login: publicProcedure
    .input(loginUserInputSchema)
    .mutation(({ input }) => loginUser(input)),

  logout: protectedProcedure
    .mutation(({ ctx }) => logoutUser(ctx.sessionId!)),

  // Translation routes
  translate: protectedProcedure
    .input(translateTextInputSchema)
    .mutation(({ input, ctx }) => translateText(input, ctx.user.id)),

  getLanguages: publicProcedure
    .query(() => getLanguages()),

  // User data routes
  getUserTranslations: protectedProcedure
    .query(({ ctx }) => getUserTranslations(ctx.user.id)),

  // Dashboard routes
  getDashboardStats: protectedProcedure
    .query(() => getDashboardStats()),

  // Session validation
  validateSession: publicProcedure
    .input(z.string())
    .query(({ input }) => validateSession(input)),
});

export type AppRouter = typeof appRouter;

async function start() {
  const port = process.env['SERVER_PORT'] || 2022;
  const server = createHTTPServer({
    middleware: (req, res, next) => {
      cors()(req, res, next);
    },
    router: appRouter,
    createContext({ req }) {
      // Extract session ID from Authorization header or cookies
      const sessionId = req.headers.authorization?.replace('Bearer ', '') || undefined;
      return {
        sessionId,
      };
    },
  });
  
  server.listen(port);
  console.log(`TRPC server listening at port: ${port}`);
}

start();
