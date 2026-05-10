import { cricketerPairs } from '../data/cricketers';

const SESSION_KEY = 'cricket-imposter-session';
const avatarColors = ['#22c55e', '#fbbf24', '#38bdf8', '#f472b6', '#a78bfa', '#fb7185', '#2dd4bf', '#f97316'];

export function generateRoomCode() {
  return String(Math.floor(1000 + Math.random() * 9000));
}

export async function isCodeTaken(client, code) {
  const { data, error } = await client.from('rooms').select('code').eq('code', code).maybeSingle();
  if (error) throw error;
  return Boolean(data);
}

export async function generateUniqueCode(client, attempts = 20) {
  for (let index = 0; index < attempts; index += 1) {
    const code = generateRoomCode();
    if (!(await isCodeTaken(client, code))) return code;
  }
  throw new Error('Could not create a unique room code. Please try again.');
}

export function pickCricketerPair(difficulty = 'easy') {
  const pool = cricketerPairs[difficulty] ?? cricketerPairs.easy;
  const pair = pool[Math.floor(Math.random() * pool.length)];
  return { normal: pair.normal, imposter: pair.imposter, era: pair.era };
}

export function shuffleArray(items) {
  const copy = [...items];
  for (let index = copy.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [copy[index], copy[swapIndex]] = [copy[swapIndex], copy[index]];
  }
  return copy;
}

export function getInitials(name = '') {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
}

export function getAvatarColor(seed = '') {
  const value = [...seed].reduce((total, char) => total + char.charCodeAt(0), 0);
  return avatarColors[value % avatarColors.length];
}

export function formatTime(totalSeconds) {
  const safeSeconds = Math.max(0, Math.floor(totalSeconds));
  const minutes = Math.floor(safeSeconds / 60);
  const seconds = safeSeconds % 60;
  return `${minutes}:${String(seconds).padStart(2, '0')}`;
}

export function saveSession(session) {
  localStorage.setItem(SESSION_KEY, JSON.stringify(session));
}

export function loadSession() {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    clearSession();
    return null;
  }
}

export function clearSession() {
  localStorage.removeItem(SESSION_KEY);
}

export function routeForStatus(status) {
  const routes = {
    waiting: '/lobby',
    revealing: '/role',
    voting: '/vote',
    finished: '/game-over',
  };
  return routes[status] ?? '/';
}

export function makeUniquePlayerName(name, players) {
  const cleanName = name.trim().replace(/\s+/g, ' ');
  const existing = new Set(players.map((player) => player.name.toLowerCase()));
  if (!existing.has(cleanName.toLowerCase())) return cleanName;

  let suffix = 2;
  let candidate = `${cleanName} ${suffix}`;
  while (existing.has(candidate.toLowerCase())) {
    suffix += 1;
    candidate = `${cleanName} ${suffix}`;
  }
  return candidate;
}

export function sortPlayers(players) {
  return [...players].sort((a, b) => {
    return new Date(a.joined_at ?? 0) - new Date(b.joined_at ?? 0);
  });
}

export function tallyVotes(players) {
  const eligible = players.filter((player) => !player.is_eliminated);
  const counts = eligible.map((player) => ({
    playerId: player.id,
    name: player.name,
    votes: players.filter((voter) => voter.voted_for === player.id).length,
  }));

  const highest = Math.max(0, ...counts.map((entry) => entry.votes));
  const leaders = counts.filter((entry) => entry.votes === highest);
  const eliminationPool = leaders.length > 0 ? leaders : counts;
  const eliminated = eliminationPool[Math.floor(Math.random() * eliminationPool.length)];

  return {
    counts: counts.sort((a, b) => b.votes - a.votes || a.name.localeCompare(b.name)),
    eliminatedPlayerId: eliminated?.playerId ?? eligible[Math.floor(Math.random() * eligible.length)]?.id,
  };
}
