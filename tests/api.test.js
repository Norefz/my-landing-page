import test from 'node:test';
import assert from 'node:assert/strict';
import githubActivity, { clearGithubActivityCache } from '../api/github-activity.js';
import contact, { clearContactRateLimits } from '../api/contact.js';

function createResponse() {
  return {
    headers: {},
    statusCode: 200,
    body: undefined,
    setHeader(name, value) { this.headers[name] = value; },
    end(value) { this.body = value ? JSON.parse(value) : undefined; },
  };
}

function setGithubToken(context, value = 'mock-github-token') {
  const originalToken = process.env.GITHUB_TOKEN;
  if (value === null) delete process.env.GITHUB_TOKEN;
  else process.env.GITHUB_TOKEN = value;
  context.after(() => {
    if (originalToken === undefined) delete process.env.GITHUB_TOKEN;
    else process.env.GITHUB_TOKEN = originalToken;
  });
}

function makeCalendar(totalContributions, contributionCount = 1) {
  return {
    totalContributions,
    months: [{ firstDay: '2026-01-01', name: 'January', totalWeeks: 1, year: 2026 }],
    weeks: [{ contributionDays: Array.from({ length: 7 }, (_, index) => ({
      date: `2026-01-0${index + 1}`,
      contributionCount: index === 0 ? contributionCount : 0,
      contributionLevel: index === 0 ? 'FIRST_QUARTILE' : 'NONE',
    })) }],
  };
}

function makeCollection(calendar) {
  return {
    startedAt: '2025-12-13T17:00:00Z',
    endedAt: '2026-12-19T16:59:59Z',
    contributionCalendar: calendar,
  };
}

test('GitHub activity returns the full account contribution calendar and caches it', async (context) => {
  clearGithubActivityCache();
  setGithubToken(context);
  const originalFetch = globalThis.fetch;
  context.after(() => { globalThis.fetch = originalFetch; clearGithubActivityCache(); });
  const requests = [];

  globalThis.fetch = async (url, options) => {
    requests.push({ url, options });
    if (url === 'https://api.github.com/graphql') {
      const payload = JSON.parse(options.body);
      assert.match(payload.query, /contributionCalendar/);
      assert.doesNotMatch(payload.query, /search\(/);
      assert.doesNotMatch(payload.query, /\$from|\$to/);
      assert.equal(payload.variables.login, 'Norefz');
      return new Response(JSON.stringify({
        data: { user: { contributionsCollection: makeCollection(makeCalendar(42, 3)) } },
      }), { status: 200 });
    }
    if (url.includes('/search/commits?')) {
      assert.match(url, /author%3ANorefz/);
      assert.match(url, /sort=committer-date&order=desc/);
      assert.equal(options.headers.Authorization, 'Bearer mock-github-token');
      return new Response(JSON.stringify({ items: [{
        sha: 'abc123',
        url: 'https://api.github.com/repos/Norefz/site/commits/abc123',
        html_url: 'https://github.com/Norefz/site/commit/abc123',
        commit: { message: 'Add recent commit card\n\nDetails', author: { date: '2026-11-30T12:00:00Z' } },
        repository: { name: 'site' },
      }] }), { status: 200 });
    }
    if (url.includes('/repos/')) {
      return new Response(JSON.stringify({ stats: { additions: 25, deletions: 4 } }), { status: 200 });
    }
    return new Response(JSON.stringify({
      data: { user: { contributionsCollection: makeCollection(makeCalendar(42, 3)) } },
    }), { status: 200 });
  };

  const res = createResponse();
  await githubActivity({ method: 'GET' }, res);
  assert.equal(res.statusCode, 200);
  assert.equal(res.body.total, 42);
  assert.equal(res.body.from, '2025-12-13T17:00:00Z');
  assert.equal(res.body.to, '2026-12-19T16:59:59Z');
  assert.equal(res.body.weeks[0].contributionDays[0].contributionCount, 3);
  assert.equal(res.body.recentCommits[0].repository, 'site');
  assert.equal(res.body.recentCommits[0].additions, 25);
  assert.equal(res.body.recentCommits[0].deletions, 4);
  assert.equal(res.body.recentCommitsStatus, 'ok');
  assert.equal(requests[0].url, 'https://api.github.com/graphql');
  assert.equal(requests[0].options.headers.Authorization, 'Bearer mock-github-token');

  const requestCount = requests.length;
  const cachedRes = createResponse();
  await githubActivity({ method: 'GET' }, cachedRes);
  assert.equal(cachedRes.statusCode, 200);
  assert.equal(cachedRes.headers['X-Activity-Cache'], 'HIT');
  assert.equal(requests.length, requestCount);
});

test('GitHub API failure is an error response, not a zero count', async (context) => {
  clearGithubActivityCache();
  setGithubToken(context);
  const originalFetch = globalThis.fetch;
  context.after(() => { globalThis.fetch = originalFetch; clearGithubActivityCache(); });
  globalThis.fetch = async () => new Response('Unavailable', { status: 503 });

  const res = createResponse();
  await githubActivity({ method: 'GET' }, res);
  assert.equal(res.statusCode, 502);
  assert.equal(res.body.status, 'error');
  assert.equal('total' in res.body, false);
});

test('missing GitHub token is reported as configuration error', async (context) => {
  clearGithubActivityCache();
  setGithubToken(context, null);
  const res = createResponse();
  await githubActivity({ method: 'GET' }, res);
  assert.equal(res.statusCode, 503);
  assert.equal(res.body.code, 'GITHUB_TOKEN_NOT_CONFIGURED');
});

test('successful GitHub API responses with no contributions report zero', async (context) => {
  clearGithubActivityCache();
  setGithubToken(context);
  const originalFetch = globalThis.fetch;
  context.after(() => { globalThis.fetch = originalFetch; clearGithubActivityCache(); });
  globalThis.fetch = async (url) => {
    if (url === 'https://api.github.com/graphql') {
      return new Response(JSON.stringify({
        data: { user: { contributionsCollection: makeCollection(makeCalendar(0, 0)) } },
      }), { status: 200 });
    }
    return new Response(JSON.stringify({ items: [] }), { status: 200 });
  };

  const res = createResponse();
  await githubActivity({ method: 'GET' }, res);
  assert.equal(res.statusCode, 200);
  assert.equal(res.body.status, 'ok');
  assert.equal(res.body.total, 0);
  assert.equal(res.body.weeks[0].contributionDays[0].contributionCount, 0);
  assert.deepEqual(res.body.recentCommits, []);
  assert.equal(res.body.recentCommitsStatus, 'ok');
});

test('recent commit API failure does not discard a valid contribution calendar', async (context) => {
  clearGithubActivityCache();
  setGithubToken(context);
  const originalFetch = globalThis.fetch;
  context.after(() => { globalThis.fetch = originalFetch; clearGithubActivityCache(); });
  globalThis.fetch = async (url) => {
    if (url === 'https://api.github.com/graphql') {
      return new Response(JSON.stringify({
        data: { user: { contributionsCollection: makeCollection(makeCalendar(5, 1)) } },
      }), { status: 200 });
    }
    return new Response('Unavailable', { status: 503 });
  };

  const res = createResponse();
  await githubActivity({ method: 'GET' }, res);
  assert.equal(res.statusCode, 200);
  assert.equal(res.body.total, 5);
  assert.equal(res.body.recentCommitsStatus, 'error');
  assert.deepEqual(res.body.recentCommits, []);
});

test('contact validates fields and reports missing email configuration', async (context) => {
  const oldKey = process.env.RESEND_API_KEY;
  const oldFrom = process.env.CONTACT_FROM_EMAIL;
  delete process.env.RESEND_API_KEY;
  delete process.env.CONTACT_FROM_EMAIL;
  context.after(() => {
    if (oldKey === undefined) delete process.env.RESEND_API_KEY; else process.env.RESEND_API_KEY = oldKey;
    if (oldFrom === undefined) delete process.env.CONTACT_FROM_EMAIL; else process.env.CONTACT_FROM_EMAIL = oldFrom;
  });

  const invalidRes = createResponse();
  await contact({ method: 'POST', body: { name: '', email: 'bad', message: '' }, headers: {} }, invalidRes);
  assert.equal(invalidRes.statusCode, 400);

  const missingConfigRes = createResponse();
  await contact({
    method: 'POST',
    body: { name: 'Erlan', email: 'recruiter@example.com', message: 'Halo' },
    headers: {},
  }, missingConfigRes);
  assert.equal(missingConfigRes.statusCode, 503);
  assert.equal(missingConfigRes.body.code, 'EMAIL_NOT_CONFIGURED');
});

test('contact sends with fixed recipient and visitor Reply-To using a mocked provider', async (context) => {
  clearContactRateLimits();
  const originalFetch = globalThis.fetch;
  const oldKey = process.env.RESEND_API_KEY;
  const oldFrom = process.env.CONTACT_FROM_EMAIL;
  process.env.RESEND_API_KEY = 'mock-resend-key';
  process.env.CONTACT_FROM_EMAIL = 'Portfolio <hello@example.com>';
  let payload;
  globalThis.fetch = async (url, options) => {
    assert.equal(url, 'https://api.resend.com/emails');
    assert.equal(options.headers.Authorization, 'Bearer mock-resend-key');
    payload = JSON.parse(options.body);
    return new Response(JSON.stringify({ id: 'mock-message-id' }), { status: 200 });
  };
  context.after(() => {
    globalThis.fetch = originalFetch;
    clearContactRateLimits();
    if (oldKey === undefined) delete process.env.RESEND_API_KEY; else process.env.RESEND_API_KEY = oldKey;
    if (oldFrom === undefined) delete process.env.CONTACT_FROM_EMAIL; else process.env.CONTACT_FROM_EMAIL = oldFrom;
  });

  const res = createResponse();
  await contact({
    method: 'POST',
    body: { name: 'Recruiter', email: 'recruiter@example.com', message: 'Mari berdiskusi.' },
    headers: { 'x-forwarded-for': '192.0.2.10' },
  }, res);
  assert.equal(res.statusCode, 200);
  assert.equal(res.body.status, 'ok');
  assert.deepEqual(payload.to, ['erlanggapratama.dev@gmail.com']);
  assert.equal(payload.reply_to, 'recruiter@example.com');
  const blockedRepeat = createResponse();
  await contact({
    method: 'POST',
    body: { name: 'Recruiter', email: 'recruiter@example.com', message: 'Mari berdiskusi.' },
    headers: { 'x-forwarded-for': '192.0.2.10' },
  }, blockedRepeat);
  assert.equal(blockedRepeat.statusCode, 429);
});
