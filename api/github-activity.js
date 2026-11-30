import { sendJson } from '../lib/server/http.js';

const CACHE_TTL_MS = 15 * 60 * 1000;
const API_ROOT = 'https://api.github.com';
const repos = [
  { owner: 'Norefz', repo: 'ritely-pos' },
  { owner: 'Norefz', repo: 'planet-fitness' },
];
const cache = new Map();

function headers() {
  return {
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
    ...(process.env.GITHUB_TOKEN ? { Authorization: `Bearer ${process.env.GITHUB_TOKEN}` } : {}),
  };
}

async function githubJson(url) {
  const response = await fetch(url, { headers: headers(), signal: AbortSignal.timeout(9000) });
  if (!response.ok) throw new Error(`GitHub API returned ${response.status}`);
  return response.json();
}

function nextPage(linkHeader) {
  const next = linkHeader?.split(',').find((part) => part.includes('rel="next"'));
  return next?.match(/<([^>]+)>/)?.[1] ?? null;
}

async function commitsForRepo({ owner, repo }, since) {
  const repository = await githubJson(`${API_ROOT}/repos/${owner}/${repo}`);
  if (!repository.default_branch) throw new Error(`Default branch missing for ${repo}`);

  const collected = [];
  const params = new URLSearchParams({
    author: 'Norefz',
    since,
    per_page: '100',
    sha: repository.default_branch,
  });
  let url = `${API_ROOT}/repos/${owner}/${repo}/commits?${params}`;
  let pageCount = 0;

  while (url) {
    if (++pageCount > 30) throw new Error(`GitHub pagination limit reached for ${repo}`);
    const response = await fetch(url, { headers: headers(), signal: AbortSignal.timeout(9000) });
    if (!response.ok) throw new Error(`GitHub API returned ${response.status} for ${repo}`);
    const page = await response.json();
    if (!Array.isArray(page)) throw new Error(`Unexpected GitHub response for ${repo}`);

    for (const item of page) {
      if (item.author?.login?.toLowerCase() !== 'norefz') continue;
      const date = item.commit?.author?.date ?? item.commit?.committer?.date;
      if (!date || new Date(date).getTime() < new Date(since).getTime()) continue;
      collected.push({
        message: item.commit.message.split('\n')[0],
        repo,
        date,
        url: item.html_url,
        sha: item.sha,
      });
    }
    url = nextPage(response.headers.get('Link'));
  }
  return collected;
}

async function getActivity() {
  const sinceDate = new Date(Date.now() - 90 * 24 * 60 * 60 * 1000);
  sinceDate.setSeconds(0, 0);
  const since = sinceDate.toISOString();
  const results = await Promise.all(repos.map((repository) => commitsForRepo(repository, since)));
  const commits = results.flat().sort((a, b) => new Date(b.date) - new Date(a.date));
  return {
    status: 'ok',
    since,
    total: commits.length,
    latest: commits.slice(0, 3),
  };
}

export function clearGithubActivityCache() {
  cache.clear();
}

export default async function githubActivity(req, res) {
  if (req.method !== 'GET') {
    return sendJson(res, 405, { status: 'error', message: 'Method not allowed.' }, { Allow: 'GET' });
  }

  const now = Date.now();
  for (const [cacheKey, entry] of cache) {
    if (entry.expiresAt <= now) cache.delete(cacheKey);
  }
  const key = new Date(now - (now % 60_000)).toISOString().slice(0, 16);
  const cached = cache.get(key);
  const cacheHeaders = { 'Cache-Control': 'public, s-maxage=900, stale-while-revalidate=3600' };
  if (cached?.data && cached.expiresAt > now) {
    return sendJson(res, 200, cached.data, { ...cacheHeaders, 'X-Activity-Cache': 'HIT' });
  }

  try {
    const pending = cached?.promise ?? getActivity();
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
