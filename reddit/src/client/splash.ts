import { requestExpandedMode } from '@devvit/web/client';

interface LeaderboardEntry {
  rank: number;
  member: string;
  cash: number;
}

interface LeaderboardResponse {
  authenticated: boolean;
  entries: LeaderboardEntry[];
  me: {
    username: string | null;
    cash: number;
    episodesCompleted: number;
    collectionCount: number;
  } | null;
}

function formatCash(amount: number): string {
  return `$${Math.max(0, Math.round(amount)).toLocaleString('en-US')}`;
}

async function hydrateSplash(): Promise<void> {
  const statusEl = document.getElementById('player-status');
  const playBtn = document.getElementById('play-btn');
  const lbEl = document.getElementById('leaderboard');

  try {
    const res = await fetch('/api/leaderboard', {
      method: 'GET',
      credentials: 'same-origin',
      cache: 'no-store',
    });
    if (!res.ok) return;
    const data = (await res.json()) as LeaderboardResponse;

    if (data.me && statusEl && playBtn) {
      statusEl.innerHTML = '';
      const cashSpan = document.createElement('span');
      cashSpan.innerHTML = `Bank: <strong>${formatCash(data.me.cash)}</strong>`;
      const relicsSpan = document.createElement('span');
      relicsSpan.innerHTML = `Gallery Relics: <strong>${data.me.collectionCount}</strong>`;
      statusEl.append(cashSpan, relicsSpan);
      statusEl.classList.add('visible');
      playBtn.textContent = 'Continue Workshop';
    }

    if (lbEl && Array.isArray(data.entries) && data.entries.length > 0) {
      lbEl.innerHTML = '';
      for (const entry of data.entries.slice(0, 3)) {
        const pill = document.createElement('span');
        pill.className = 'lb-pill';
        const safeName = entry.member.length > 14 ? `${entry.member.slice(0, 13)}...` : entry.member;
        const label = document.createTextNode(`#${entry.rank} u/${safeName} `);
        const val = document.createElement('b');
        val.textContent = formatCash(entry.cash);
        pill.append(label, val);
        lbEl.appendChild(pill);
      }
      lbEl.classList.add('visible');
    }
  } catch {
    // Non-fatal: splash still launches cleanly without leaderboard data
  }
}

function bindPlayButton(): void {
  const playBtn = document.getElementById('play-btn');
  if (!playBtn) return;

  playBtn.addEventListener('click', (event) => {
    try {
      requestExpandedMode(event, 'game');
    } catch {
      window.location.href = './game.html';
    }
  });
}

bindPlayButton();
void hydrateSplash();
