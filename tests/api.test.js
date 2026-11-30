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

function makeGithubCommit({ repo = 'ritely-pos', sha, message, date, login = 'Norefz' }) {
  return {
    sha,
    html_url: `https://github.com/Norefz/${repo}/commit/${sha}`,
    author: { login },
    commit: { message, author: { date } },
  };
}

test('GitHub activity paginates, filters by Norefz, sorts, counts and caches results', async (context) => {
  clearGithubActivityCache();
  const originalFetch = globalThis.fetch;
  context.after(() => { globalThis.fetch = originalFetch; clearGithubActivityCache(); });
  const firstDate = new Date(Date.now() - 60_000).toISOString();
  const crossRepoDate = new Date(Date.now() - 90_000).toISOString();
  const secondDate = new Date(Date.now() - 120_000).toISOString();
  const requests = [];

  globalThis.fetch = async (url) => {
    const parsed = new URL(url);
    requests.push(parsed.href);
    if (parsed.pathname === '/repos/Norefz/ritely-pos' || parsed.pathname === '/repos/Norefz/planet-fitness') {
      return new Response(JSON.stringify({ default_branch: 'main' }), { status: 200 });
    }
    if (parsed.pathname === '/repos/Norefz/ritely-pos/commits' && parsed.searchParams.get('page') === '2') {
      return new Response(JSON.stringify([
        makeGithubCommit({ sha: 'a2', message: 'Commit from other author', date: firstDate, login: 'someone-else' }),
        makeGithubCommit({ sha: 'a1', message: 'Add cart checkout', date: secondDate }),
      ]), { status: 200 });
    }
    if (parsed.pathname === '/repos/Norefz/ritely-pos/commits') {
      return new Response(JSON.stringify([
        makeGithubCommit({ sha: 'a3', message: 'Fix payment webhook', date: firstDate }),
      ]), {
        status: 200,
        headers: { Link: '<https://api.github.com/repos/Norefz/ritely-pos/commits?page=2>; rel="next"' },
      });
    }
    if (parsed.pathname === '/repos/Norefz/planet-fitness/commits') {
      return new Response(JSON.stringify([
        makeGithubCommit({ repo: 'planet-fitness', sha: 'p1', message: 'Add mentor session booking', date: crossRepoDate }),
      ]), { status: 200 });
    }
    throw new Error(`Unexpected request ${parsed.href}`);
  };

  const res = createResponse();
  await githubActivity({ method: 'GET' }, res);
  assert.equal(res.statusCode, 200);
  assert.equal(res.body.total, 3);
  assert.equal(res.body.latest.length, 3);
  assert.equal(res.body.latest[0].sha, 'a3');
  assert.equal(res.body.latest[1].sha, 'p1');
  assert.equal(res.body.latest[1].repo, 'planet-fitness');
  assert.ok(requests.some((url) => new URL(url).searchParams.get('sha') === 'main'));
  assert.ok(requests.some((url) => new URL(url).searchParams.get('author') === 'Norefz'));

  const requestCount = requests.length;
  const cachedRes = createResponse();
  await githubActivity({ method: 'GET' }, cachedRes);
  assert.equal(cachedRes.statusCode, 200);
  assert.equal(cachedRes.headers['X-Activity-Cache'], 'HIT');
  assert.equal(requests.length, requestCount);
});

test('GitHub API failure is an error response, not a zero count', async (context) => {
  clearGithubActivityCache();
  const originalFetch = globalThis.fetch;
  context.after(() => { globalThis.fetch = originalFetch; clearGithubActivityCache(); });
  globalThis.fetch = async () => new Response('Unavailable', { status: 503 });

  const res = createResponse();
  await githubActivity({ method: 'GET' }, res);
  assert.equal(res.statusCode, 502);
  assert.equal(res.body.status, 'error');
  assert.equal('total' in res.body, false);
});

test('successful GitHub API responses with no matching commits report zero', async (context) => {
  clearGithubActivityCache();
  const originalFetch = globalThis.fetch;
  context.after(() => { globalThis.fetch = originalFetch; clearGithubActivityCache(); });
  globalThis.fetch = async (url) => {
    const pathname = new URL(url).pathname;
    if (pathname.endsWith('/commits')) return new Response(JSON.stringify([]), { status: 200 });
    return new Response(JSON.stringify({ default_branch: 'main' }), { status: 200 });
  };

  const res = createResponse();
  await githubActivity({ method: 'GET' }, res);
  assert.equal(res.statusCode, 200);
  assert.equal(res.body.status, 'ok');
  assert.equal(res.body.total, 0);
  assert.deepEqual(res.body.latest, []);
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
