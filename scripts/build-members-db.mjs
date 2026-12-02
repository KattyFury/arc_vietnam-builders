// Builds data/arc-house-members.db (SQLite) from an Arc House member dump.
// Usage: node scripts/build-members-db.mjs data/arc-house-members.json
// The data holds personal info: data/ is gitignored, never commit it.
import { readFileSync, rmSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';

const dump = JSON.parse(readFileSync(process.argv[2], 'utf8'));
const out = 'data/arc-house-members.db';
rmSync(out, { force: true });
const db = new DatabaseSync(out);

db.exec(`
CREATE TABLE members (user_id TEXT PRIMARY KEY, name TEXT, headline TEXT, position TEXT, company TEXT,
  city TEXT, state TEXT, country TEXT, location TEXT, points INTEGER, badge_count INTEGER, badges TEXT,
  x_url TEXT, github_url TEXT, company_url TEXT, linkedin_url TEXT, region TEXT, sectors TEXT,
  languages TEXT, about TEXT, picture_url TEXT, raw_json TEXT);
CREATE TABLE answers (user_id TEXT, question TEXT, value TEXT);
CREATE TABLE contributions (user_id TEXT, name TEXT, count INTEGER, occurred_at TEXT);
CREATE TABLE events (user_id TEXT, kind TEXT, name TEXT, type TEXT, started_at TEXT, club TEXT, roles TEXT);
`);

const insert = (table, row) =>
  db.prepare(`INSERT INTO ${table} VALUES (${row.map(() => '?').join(',')})`).run(...row.map((v) => v ?? null));

db.exec('BEGIN');
for (const { userId, card, modal, contrib, certs } of dump) {
  const p = modal?.tenantUser ?? card;
  const answers = (p.profileQuestionAnswers ?? []).map((a) => [a.formQuestion?.title ?? '', [a.value].flat().join('\n')]);
  const find = (re) => answers.find(([q]) => re.test(q))?.[1];
  const custom = contrib?.customContributions;
  const customRecords = custom?.records ?? custom ?? [];

  insert('members', [
    userId, p.displayName, p.headline, p.position, card?.company?.name, p.city, p.state, p.country,
    p.displayLocation, p.totalContributionPoints, p.totalContributionBadgeCount,
    (p.contributionStatistics ?? []).filter((s) => s.countType === 'Badge').map((s) => s.countSource?.name).join(', '),
    find(/^x\b|twitter/i), find(/github/i), find(/company url|website/i), p.linkedinProfileUrl,
    find(/region/i), find(/sector/i), find(/language/i), p.positionSummary, p.pictureUrl,
    JSON.stringify({ card, modal, contrib, certs }),
  ]);
  for (const [q, v] of answers) insert('answers', [userId, q, v]);
  for (const c of customRecords) insert('contributions', [userId, c.contributionRole?.name, c.count, c.occurredAt]);
  for (const [kind, key] of [['past', 'pastEventContributions'], ['live', 'liveEventContributions']]) {
    for (const e of contrib?.[key]?.records ?? []) {
      const g = e.group ?? {};
      insert('events', [userId, kind, g.name, g.displayEventType ?? g.eventType, g.startedAt, g.club?.name, (e.roleNames ?? []).join(', ')]);
    }
  }
}
db.exec('COMMIT');

const count = (t) => db.prepare(`SELECT COUNT(*) n FROM ${t}`).get().n;
console.log(['members', 'answers', 'contributions', 'events'].map((t) => `${t}=${count(t)}`).join(' '));
console.log(JSON.stringify(db.prepare(`SELECT COUNT(x_url) x, COUNT(github_url) github, COUNT(about) about,
  COUNT(region) region, COUNT(sectors) sectors, COUNT(languages) languages FROM members`).get()));
