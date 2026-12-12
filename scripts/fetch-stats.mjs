import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises';

const root = new URL('../', import.meta.url);
const { login } = JSON.parse(await readFile(new URL('profile.json', root), 'utf8'));
assert.match(login, /^[a-zA-Z0-9-]{1,39}$/);

// Use completed UTC dates only. A day's activity can change while it is in progress.
const dayMs = 86_400_000;
const today = Math.floor(Date.now() / dayMs) * dayMs;
const dateAt = i => new Date(today + (i - 365) * dayMs).toISOString().slice(0, 10);
const from = dateAt(0);
const to = dateAt(364);

// Query visibility and counts only. A local gh session may have more access
// than the repository's Actions token. Never publish a mixed-visibility calendar.
const query = `
  query Activity($login: String!, $from: DateTime!, $to: DateTime!) {
    user(login: $login) {
      contributionsCollection(from: $from, to: $to) {
        contributionCalendar {
          totalContributions
          weeks { contributionDays { date contributionCount } }
        }
        commits: commitContributionsByRepository(maxRepositories: 100) {
          repository { visibility } contributions { totalCount }
        }
        pullRequests: pullRequestContributionsByRepository(maxRepositories: 100) {
          repository { visibility } contributions { totalCount }
        }
        issues: issueContributionsByRepository(maxRepositories: 100) {
          repository { visibility } contributions { totalCount }
        }
        reviews: pullRequestReviewContributionsByRepository(maxRepositories: 100) {
          repository { visibility } contributions { totalCount }
        }
        repositories: repositoryContributions(first: 100) {
          nodes { repository { visibility } }
          pageInfo { hasNextPage }
        }
      }
    }
  }`;

async function requestActivity() {
  const body = JSON.stringify({
    query, variables: { login, from: from + 'T00:00:00Z', to: to + 'T23:59:59Z' },
  });
  if (!process.env.GITHUB_TOKEN) {
    return JSON.parse(execFileSync('gh', ['api', 'graphql', '--input', '-'], {
      input: body, encoding: 'utf8', timeout: 30_000,
    }));
  }
  const response = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: 'Bearer ' + process.env.GITHUB_TOKEN,
    },
    body, signal: AbortSignal.timeout(30_000),
  });
  assert(response.ok, 'GitHub GraphQL HTTP ' + response.status);
  return response.json();
}

function count(value) {
  assert(Number.isSafeInteger(value) && value >= 0, 'Invalid contribution count');
  return value;
}

function publicCount(groups) {
  return groups.reduce((sum, { repository, contributions }) => {
    assert.equal(repository.visibility, 'PUBLIC', 'Use a public-only GitHub token');
    return sum + count(contributions.totalCount);
  }, 0);
}

const result = await requestActivity();
assert(!result.errors?.length && result.data?.user, 'Incomplete GitHub GraphQL response');
const activity = result.data.user.contributionsCollection;
const calendar = activity.contributionCalendar;
const days = calendar.weeks.flatMap(week => week.contributionDays)
  .map(({ date, contributionCount }) => ({ date, count: count(contributionCount) }));
assert.equal(days.length, 365, 'Incomplete calendar');
days.forEach((day, i) => assert.equal(day.date, dateAt(i), 'Unexpected calendar date'));

const total = count(calendar.totalContributions);
assert.equal(days.reduce((sum, day) => sum + day.count, 0), total, 'Inconsistent calendar');
const commits = publicCount(activity.commits);
const pullRequests = publicCount(activity.pullRequests);
const { nodes, pageInfo } = activity.repositories;
assert.equal(pageInfo.hasNextPage, false, 'Incomplete repository counts');
assert(nodes.every(item => item.repository.visibility === 'PUBLIC'), 'Use a public-only GitHub token');
const verified = commits + pullRequests + publicCount(activity.issues)
  + publicCount(activity.reviews) + nodes.length;
assert.equal(total, verified, 'Cannot verify the entire calendar as public');

const snapshot = { from, to, total, commits, pullRequests, days };
const destination = new URL('data/activity.json', root);
const temporary = new URL('data/activity.json.' + process.pid + '.tmp', root);
await mkdir(new URL('data/', root), { recursive: true });
try {
  await writeFile(temporary, JSON.stringify(snapshot, null, 2) + '\n');
  await rename(temporary, destination);
} finally {
  await rm(temporary, { force: true });
}
console.log('Verified public contributions:', total, 'from', from, 'through', to);
