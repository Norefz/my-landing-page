import { sendJson } from '../lib/server/http.js';

const CACHE_TTL_MS = 60 * 1000;
const API_URL = 'https://api.github.com/graphql';
const GITHUB_LOGIN = 'Norefz';
const cache = new Map();

const CONTRIBUTION_QUERY = `
  query PortfolioContributions($login: String!) {
    user(login: $login) {
      contributionsCollection {
        startedAt
        endedAt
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

async function getRecentCommits(token) {
  const headers = {
    Accept: 'application/vnd.github+json',
    Authorization: `Bearer ${token}`,
    'X-GitHub-Api-Version': '2022-11-28',
  };
  const response = await fetch('https://api.github.com/search/commits?q=author%3ANorefz&sort=committer-date&order=desc&per_page=3', {
    headers,
    signal: AbortSignal.timeout(9000),
  });
  if (!response.ok) throw new Error(`GitHub commit search returned ${response.status}`);
  const result = await response.json();
  if (!Array.isArray(result.items)) throw new Error('GitHub commit search results were missing');

  return Promise.all(result.items.map(async (item) => {
    let additions = null;
    let deletions = null;
    try {
      const detailResponse = await fetch(item.url, { headers, signal: AbortSignal.timeout(9000) });
      if (detailResponse.ok) {
        const detail = await detailResponse.json();
        additions = detail.stats?.additions ?? null;
        deletions = detail.stats?.deletions ?? null;
      }
    } catch {
      // Commit title, repository, date and link are enough if stats are unavailable.
    }
    return {
      sha: item.sha,
      message: item.commit?.message?.split('\n')[0] ?? 'Untitled commit',
      date: item.commit?.author?.date ?? item.commit?.committer?.date,
      url: item.html_url,
      additions,
      deletions,
      repository: item.repository?.name ?? 'repository',
    };
  }));
}

async function getActivity(token) {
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
      variables: { login: GITHUB_LOGIN },
    }),
    signal: AbortSignal.timeout(9000),
  });

  if (!response.ok) throw new Error(`GitHub GraphQL API returned ${response.status}`);
  const result = await response.json();
  if (result.errors?.length) {
    console.error('GitHub GraphQL query errors:', result.errors.map(({ message, path }) => ({ message, path })));
    throw new Error(`GitHub GraphQL returned ${result.errors.length} error(s)`);
  }

  const collection = result.data?.user?.contributionsCollection;
  const calendar = collection?.contributionCalendar;
  if (!collection?.startedAt || !collection?.endedAt || !calendar || !Array.isArray(calendar.weeks) || !Array.isArray(calendar.months)) {
    throw new Error('GitHub contribution calendar was missing from the response');
  }
  let recentCommits = [];
  let recentCommitsStatus = 'ok';
  try {
    recentCommits = await getRecentCommits(token);
  } catch (error) {
    recentCommitsStatus = 'error';
    console.error('GitHub recent commits request failed:', error);
  }

  return {
    status: 'ok',
    total: calendar.totalContributions,
    from: collection.startedAt,
    to: collection.endedAt,
    months: calendar.months,
    weeks: calendar.weeks.map((week) => ({
      contributionDays: week.contributionDays.map(({ date, contributionCount, contributionLevel }) => ({
        date,
        contributionCount,
        contributionLevel,
      })),
    })),
    recentCommitsStatus,
    recentCommits,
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
  // Keep caching inside the function only. Vercel's stale-while-revalidate cache
  // can otherwise keep an older recent-commits list after GitHub has indexed new commits.
  const cacheHeaders = { 'Cache-Control': 'no-store' };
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
