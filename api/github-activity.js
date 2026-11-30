import { sendJson } from '../lib/server/http.js';

const CACHE_TTL_MS = 15 * 60 * 1000;
const API_URL = 'https://api.github.com/graphql';
const GITHUB_LOGIN = 'Norefz';
const cache = new Map();

const CONTRIBUTION_QUERY = `
  query PortfolioContributions($login: String!, $from: DateTime!, $to: DateTime!) {
    user(login: $login) {
      contributionsCollection(from: $from, to: $to) {
        contributionCalendar {
          totalContributions
          months { firstDay name totalWeeks year }
          weeks {
            contributionDays { date contributionCount contributionLevel }
          }
        }
      }
    }
  }
`;

async function getActivity(token) {
  const to = new Date();
  const from = new Date(to.getTime() - 365 * 24 * 60 * 60 * 1000);
  const response = await fetch(API_URL, {
    method: 'POST',
    headers: {
      Accept: 'application/vnd.github+json',
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      'X-GitHub-Api-Version': '2022-11-28',
    },
    body: JSON.stringify({
      query: CONTRIBUTION_QUERY,
      variables: { login: GITHUB_LOGIN, from: from.toISOString(), to: to.toISOString() },
    }),
    signal: AbortSignal.timeout(9000),
  });

  if (!response.ok) throw new Error(`GitHub GraphQL API returned ${response.status}`);
  const result = await response.json();
  if (result.errors?.length) throw new Error(`GitHub GraphQL returned ${result.errors.length} error(s)`);

  const calendar = result.data?.user?.contributionsCollection?.contributionCalendar;
  if (!calendar || !Array.isArray(calendar.weeks) || !Array.isArray(calendar.months)) {
    throw new Error('GitHub contribution calendar was missing from the response');
  }

  return {
    status: 'ok',
    total: calendar.totalContributions,
    from: from.toISOString(),
    to: to.toISOString(),
    months: calendar.months,
    weeks: calendar.weeks.map((week) => ({
      contributionDays: week.contributionDays.map(({ date, contributionCount, contributionLevel }) => ({
        date,
        contributionCount,
        contributionLevel,
      })),
    })),
  };
}

export function clearGithubActivityCache() {
  cache.clear();
}

export default async function githubActivity(req, res) {
  if (req.method !== 'GET') {
    return sendJson(res, 405, { status: 'error', message: 'Method not allowed.' }, { Allow: 'GET' });
  }

  const token = process.env.GITHUB_TOKEN;
  if (!token) {
    return sendJson(res, 503, {
      status: 'error',
      code: 'GITHUB_TOKEN_NOT_CONFIGURED',
      message: 'GitHub contribution activity requires a server-side GITHUB_TOKEN.',
    }, { 'Cache-Control': 'no-store' });
  }

  const now = Date.now();
  for (const [cacheKey, entry] of cache) {
    if (entry.expiresAt <= now) cache.delete(cacheKey);
  }
  const key = `contributions:${GITHUB_LOGIN.toLowerCase()}`;
  const cached = cache.get(key);
  const cacheHeaders = { 'Cache-Control': 'public, s-maxage=900, stale-while-revalidate=3600' };
  if (cached?.data && cached.expiresAt > now) {
    return sendJson(res, 200, cached.data, { ...cacheHeaders, 'X-Activity-Cache': 'HIT' });
  }

  try {
    const pending = cached?.promise ?? getActivity(token);
    cache.set(key, { promise: pending, expiresAt: now + CACHE_TTL_MS });
    const data = await pending;
    cache.set(key, { data, expiresAt: Date.now() + CACHE_TTL_MS });
    return sendJson(res, 200, data, { ...cacheHeaders, 'X-Activity-Cache': 'MISS' });
  } catch (error) {
    cache.delete(key);
    console.error('GitHub activity request failed:', error);
    return sendJson(
      res,
      502,
      { status: 'error', message: 'GitHub activity is currently unavailable.' },
      { 'Cache-Control': 'no-store' },
    );
  }
}
