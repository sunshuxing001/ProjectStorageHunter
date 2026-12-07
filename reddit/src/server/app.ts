import express, { type Express, type Request, type Response } from 'express';
import {
  deleteUserSave,
  getTopLeaderboard,
  loadUserSave,
  saveUserSave,
  type RedisClientLike,
} from './storage.js';

export interface RedditClientLike {
  getCurrentUsername(): Promise<string | undefined>;
  submitCustomPost(opts: {
    subredditName?: string;
    title: string;
    entry?: string;
  }): Promise<{ id: string; url: string }>;
}

export interface DevvitContextLike {
  userId?: string;
  username?: string;
  subredditName?: string;
}

export interface CreateAppDeps {
  redis: RedisClientLike;
  reddit: RedditClientLike;
  getContext: () => DevvitContextLike;
}

async function resolveUsername(
  reddit: RedditClientLike,
  ctx: DevvitContextLike
): Promise<string | null> {
  if (ctx.username) return ctx.username;
  try {
    const name = await reddit.getCurrentUsername();
    return name ?? null;
  } catch {
    return null;
  }
}

export function createApp({ redis, reddit, getContext }: CreateAppDeps): Express {
  const app = express();
  app.use(express.json({ limit: '256kb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  app.get('/api/state', async (_req: Request, res: Response) => {
    try {
      const ctx = getContext();
      const userId = ctx.userId;
      if (!userId) {
        return res.json({
          authenticated: false,
          userId: null,
          username: null,
          state: null,
          updatedAt: null,
          summary: null,
        });
      }

      const [username, loaded] = await Promise.all([
        resolveUsername(reddit, ctx),
        loadUserSave(redis, userId),
      ]);

      return res.json({
        authenticated: true,
        userId,
        username,
        state: loaded.state,
        updatedAt: loaded.updatedAt,
        summary: loaded.summary,
      });
    } catch (err) {
      console.error('GET /api/state failed:', err);
      return res.status(500).json({ error: 'Failed to load player state.' });
    }
  });

  app.post('/api/state', async (req: Request, res: Response) => {
    try {
      const ctx = getContext();
      const userId = ctx.userId;
      if (!userId) {
        return res.json({ saved: false, anonymous: true });
      }

      const rawBodyState = req.body?.state;
      const stateJson =
        typeof rawBodyState === 'string'
          ? rawBodyState
          : rawBodyState && typeof rawBodyState === 'object'
            ? JSON.stringify(rawBodyState)
            : '';

      const username = await resolveUsername(reddit, ctx);
      const result = await saveUserSave(redis, userId, username, stateJson);
      if (!result.ok) {
        return res.status(400).json({ saved: false, error: result.error });
      }

      return res.json({
        saved: true,
        updatedAt: result.updatedAt,
        summary: result.summary,
      });
    } catch (err) {
      console.error('POST /api/state failed:', err);
      return res.status(500).json({ saved: false, error: 'Failed to save player state.' });
    }
  });

  app.delete('/api/state', async (_req: Request, res: Response) => {
    try {
      const ctx = getContext();
      const userId = ctx.userId;
      if (!userId) {
        return res.json({ deleted: false, anonymous: true });
      }

      const username = await resolveUsername(reddit, ctx);
      await deleteUserSave(redis, userId, username);
      return res.json({ deleted: true });
    } catch (err) {
      console.error('DELETE /api/state failed:', err);
      return res.status(500).json({ deleted: false, error: 'Failed to reset player state.' });
    }
  });

  app.get('/api/leaderboard', async (_req: Request, res: Response) => {
    try {
      const ctx = getContext();
      const userId = ctx.userId;
      const entries = await getTopLeaderboard(redis, 10);

      if (!userId) {
        return res.json({
          authenticated: false,
          entries,
          me: null,
        });
      }

      const [username, loaded] = await Promise.all([
        resolveUsername(reddit, ctx),
        loadUserSave(redis, userId),
      ]);

      return res.json({
        authenticated: true,
        entries,
        me: loaded.summary
          ? {
              username,
              ...loaded.summary,
              updatedAt: loaded.updatedAt,
            }
          : null,
      });
    } catch (err) {
      console.error('GET /api/leaderboard failed:', err);
      return res.status(500).json({ error: 'Failed to load leaderboard.' });
    }
  });

  app.post('/internal/on-app-install', async (_req: Request, res: Response) => {
    try {
      const ctx = getContext();
      const post = await reddit.submitCustomPost({
        subredditName: ctx.subredditName,
        title: 'Storage Hunter: Clean & Flip - Bid, Restore & Appraise!',
        entry: 'default',
      });
      return res.json({
        status: 'ok',
        postId: post.id,
        navigateTo: post.url,
      });
    } catch (err) {
      console.error('POST /internal/on-app-install failed:', err);
      return res.status(500).json({ status: 'error', message: 'Failed to create initial post.' });
    }
  });

  app.post('/internal/menu/post-create', async (_req: Request, res: Response) => {
    try {
      const ctx = getContext();
      const post = await reddit.submitCustomPost({
        subredditName: ctx.subredditName,
        title: 'Storage Hunter: Clean & Flip - Bid, Restore & Appraise!',
        entry: 'default',
      });
      return res.json({
        navigateTo: post.url,
      });
    } catch (err) {
      console.error('POST /internal/menu/post-create failed:', err);
      return res.status(500).json({
        showToast: 'Failed to create Storage Hunter post.',
      });
    }
  });

  return app;
}
