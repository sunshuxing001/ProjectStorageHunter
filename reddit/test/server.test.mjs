import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { after, before, describe, it } from 'node:test';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { build } from 'esbuild';

const __dirname = dirname(fileURLToPath(import.meta.url));
const redditRoot = resolve(__dirname, '..');

class MockRedis {
  constructor() {
    this.kv = new Map();
    this.zsets = new Map();
  }

  async get(key) {
    return this.kv.get(key);
  }

  async set(key, value) {
    this.kv.set(key, String(value));
    return 'OK';
  }

  async del(...keys) {
    for (const k of keys) {
      this.kv.delete(k);
    }
  }

  async zAdd(key, ...members) {
    let map = this.zsets.get(key);
    if (!map) {
      map = new Map();
      this.zsets.set(key, map);
    }
    let added = 0;
    for (const item of members) {
      if (!map.has(item.member)) added += 1;
      map.set(item.member, Number(item.score));
    }
    return added;
  }

  async zRem(key, members) {
    const map = this.zsets.get(key);
    if (!map) return 0;
    let removed = 0;
    for (const m of members) {
      if (map.delete(m)) removed += 1;
    }
    return removed;
  }

  async zRange(key, start, stop, options = { by: 'rank' }) {
    const map = this.zsets.get(key);
    if (!map) return [];
    const arr = Array.from(map.entries()).map(([member, score]) => ({ member, score }));
    arr.sort((a, b) => (options.reverse ? b.score - a.score : a.score - b.score));
    const s = Number(start);
    const e = Number(stop);
    const endIdx = e < 0 ? arr.length + e + 1 : e + 1;
    return arr.slice(s, endIdx);
  }
}

describe('Reddit Devvit server & Redis persistence', () => {
  let tmpDir;
  let createApp;
  let server;
  let baseUrl;
  let mockRedis;
  let currentContext;
  let createdPosts;

  before(async () => {
    tmpDir = mkdtempSync(join(tmpdir(), 'sh-reddit-test-'));
    const outFile = join(tmpDir, 'app.cjs');
    await build({
      entryPoints: [resolve(redditRoot, 'src/server/app.ts')],
      outfile: outFile,
      bundle: true,
      format: 'cjs',
      platform: 'node',
      target: ['node22'],
    });
    const mod = await import(pathToFileURL(outFile).href);
    createApp = mod.createApp;

    mockRedis = new MockRedis();
    createdPosts = [];
    currentContext = {
      userId: 't2_alice',
      username: 'alice_hunter',
      subredditName: 'storagehunter_test',
    };

    const mockReddit = {
      async getCurrentUsername() {
        return currentContext.username;
      },
      async submitCustomPost(opts) {
        const post = {
          id: `t3_post_${createdPosts.length + 1}`,
          url: `https://www.reddit.com/r/${opts.subredditName}/comments/mock${createdPosts.length + 1}/`,
          ...opts,
        };
        createdPosts.push(post);
        return post;
      },
    };

    const app = createApp({
      redis: mockRedis,
      reddit: mockReddit,
      getContext: () => currentContext,
    });

    await new Promise((resolveListen) => {
      server = app.listen(0, '127.0.0.1', () => {
        const addr = server.address();
        baseUrl = `http://127.0.0.1:${addr.port}`;
        resolveListen();
      });
    });
  });

  after(async () => {
    if (server) {
      await new Promise((resolveClose) => server.close(resolveClose));
    }
    if (tmpDir) {
      rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  it('handles unauthenticated GET/POST/DELETE /api/state gracefully', async () => {
    currentContext = { subredditName: 'storagehunter_test' };

    const getRes = await fetch(`${baseUrl}/api/state`);
    assert.equal(getRes.status, 200);
    const getBody = await getRes.json();
    assert.deepEqual(getBody, {
      authenticated: false,
      userId: null,
      username: null,
      state: null,
      updatedAt: null,
      summary: null,
    });

    const postRes = await fetch(`${baseUrl}/api/state`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ state: JSON.stringify({ version: 1, cash: 600 }) }),
    });
    assert.equal(postRes.status, 200);
    assert.deepEqual(await postRes.json(), { saved: false, anonymous: true });

    const delRes = await fetch(`${baseUrl}/api/state`, { method: 'DELETE' });
    assert.equal(delRes.status, 200);
    assert.deepEqual(await delRes.json(), { deleted: false, anonymous: true });
  });

  it('persists, reloads, ranks on leaderboard, and deletes authenticated user saves in Redis', async () => {
    currentContext = {
      userId: 't2_alice',
      username: 'alice_hunter',
      subredditName: 'storagehunter_test',
    };

    const emptyRes = await fetch(`${baseUrl}/api/state`);
    assert.equal(emptyRes.status, 200);
    const emptyJson = await emptyRes.json();
    assert.equal(emptyJson.authenticated, true);
    assert.equal(emptyJson.state, null);

    const aliceSave = JSON.stringify({
      version: 1,
      cash: 2450,
      episodesCompleted: 4,
      gallery: { gramophone: { grade: 'S', value: 900 }, arcade: { grade: 'A', value: 650 } },
      curatedShowcase: ['gramophone', 'arcade'],
      ticketBoxCash: 120,
      act: 'workshop',
    });

    const saveRes = await fetch(`${baseUrl}/api/state`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ state: aliceSave }),
    });
    assert.equal(saveRes.status, 200);
    const saveBody = await saveRes.json();
    assert.equal(saveBody.saved, true);
    assert.deepEqual(saveBody.summary, {
      cash: 2450,
      episodesCompleted: 4,
      collectionCount: 2,
    });

    const loadedRes = await fetch(`${baseUrl}/api/state`);
    const loadedBody = await loadedRes.json();
    assert.equal(loadedBody.authenticated, true);
    assert.equal(loadedBody.username, 'alice_hunter');
    assert.equal(loadedBody.state, aliceSave);
    assert.equal(loadedBody.summary.cash, 2450);

    // Second user with higher cash
    currentContext = {
      userId: 't2_bob',
      username: 'bob_flipper',
      subredditName: 'storagehunter_test',
    };
    const bobSave = JSON.stringify({
      version: 1,
      cash: 5120,
      episodesCompleted: 9,
      gallery: {
        gramophone: { grade: 'S', value: 900 },
        diving: { grade: 'S', value: 1200 },
        leica: { grade: 'S', value: 1500 },
      },
      curatedShowcase: ['gramophone', 'diving', 'leica'],
      ticketBoxCash: 250,
      act: 'auction',
    });
    await fetch(`${baseUrl}/api/state`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ state: bobSave }),
    });

    const lbRes = await fetch(`${baseUrl}/api/leaderboard`);
    assert.equal(lbRes.status, 200);
    const lbBody = await lbRes.json();
    assert.equal(lbBody.entries.length, 2);
    assert.deepEqual(lbBody.entries[0], { rank: 1, member: 'bob_flipper', cash: 5120 });
    assert.deepEqual(lbBody.entries[1], { rank: 2, member: 'alice_hunter', cash: 2450 });
    assert.equal(lbBody.me.cash, 5120);
    assert.equal(lbBody.me.collectionCount, 3);

    // Delete Alice's save
    currentContext = {
      userId: 't2_alice',
      username: 'alice_hunter',
      subredditName: 'storagehunter_test',
    };
    const delRes = await fetch(`${baseUrl}/api/state`, { method: 'DELETE' });
    assert.equal(delRes.status, 200);
    assert.deepEqual(await delRes.json(), { deleted: true });

    const afterDelRes = await fetch(`${baseUrl}/api/state`);
    const afterDelBody = await afterDelRes.json();
    assert.equal(afterDelBody.state, null);

    const lbAfterDel = await (await fetch(`${baseUrl}/api/leaderboard`)).json();
    assert.equal(lbAfterDel.entries.length, 1);
    assert.equal(lbAfterDel.entries[0].member, 'bob_flipper');
  });

  it('rejects malformed or oversized save payloads with 400', async () => {
    currentContext = {
      userId: 't2_alice',
      username: 'alice_hunter',
      subredditName: 'storagehunter_test',
    };

    const badJsonRes = await fetch(`${baseUrl}/api/state`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ state: '{not valid json' }),
    });
    assert.equal(badJsonRes.status, 400);

    const oversized = JSON.stringify({
      version: 1,
      cash: 100,
      pad: 'x'.repeat(140000),
    });
    const bigRes = await fetch(`${baseUrl}/api/state`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ state: oversized }),
    });
    assert.equal(bigRes.status, 400);

    const spoofCashRes = await fetch(`${baseUrl}/api/state`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ state: JSON.stringify({ version: 1, cash: 9_999_999_999 }) }),
    });
    assert.equal(spoofCashRes.status, 400);
  });

  it('preserves peak leaderboard wealth across Prestige cash resets', async () => {
    currentContext = {
      userId: 't2_prestige',
      username: 'prestige_master',
      subredditName: 'storagehunter_test',
    };
    await fetch(`${baseUrl}/api/state`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ state: JSON.stringify({ version: 1, cash: 26500, prestigeTier: 0 }) }),
    });
    await fetch(`${baseUrl}/api/state`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ state: JSON.stringify({ version: 1, cash: 600, prestigeTier: 1 }) }),
    });
    const stBody = await (await fetch(`${baseUrl}/api/state`)).json();
    assert.equal(stBody.summary.cash, 600);
    const lbBody = await (await fetch(`${baseUrl}/api/leaderboard`)).json();
    const entry = lbBody.entries.find((e) => e.member === 'prestige_master');
    assert.ok(entry);
    assert.equal(entry.cash, 26500);
  });

  it('creates custom posts on install trigger and moderator menu action', async () => {
    currentContext = {
      userId: 't2_mod',
      username: 'mod_user',
      subredditName: 'storagehunter_test',
    };

    const installRes = await fetch(`${baseUrl}/internal/on-app-install`, { method: 'POST' });
    assert.equal(installRes.status, 200);
    const installBody = await installRes.json();
    assert.equal(installBody.status, 'ok');
    assert.ok(installBody.postId);

    const menuRes = await fetch(`${baseUrl}/internal/menu/post-create`, { method: 'POST' });
    assert.equal(menuRes.status, 200);
    const menuBody = await menuRes.json();
    assert.ok(menuBody.navigateTo.startsWith('https://www.reddit.com/r/storagehunter_test/'));
    assert.equal(createdPosts.length, 2);
    assert.equal(createdPosts[0].entry, 'default');
    assert.equal(createdPosts[1].entry, 'default');
  });
});
