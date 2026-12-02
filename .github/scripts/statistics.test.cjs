// SPDX-FileCopyrightText: 2026 SAP SE or an SAP affiliate company and terraform-landingpage-for-btp contributors
//
// SPDX-License-Identifier: CC-BY-4.0

const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { test } = require('node:test');
const createSignedCommit = require('./create-signed-commit.cjs');
const publishStatistics = require('./publish-statistics.cjs');

test('daily history survives delayed publication, squash merge, and PR branch deletion', async () => {
  const originalDir = process.cwd();
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'statistics-test-'));
  const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).trim();
  const context = { repo: { owner: 'test', repo: 'site' }, runId: 1 };
  const commits = [];
  const pulls = [];
  const core = { info() {}, setOutput() {} };
  const exec = {
    async getExecOutput(command, args) {
      return { stdout: execFileSync(command, args, { encoding: 'utf8' }), exitCode: 0 };
    },
  };
  // Emulate the commit API with an isolated index, leaving the workflow's
  // checkout of main untouched, as the real remote API does.
  const github = {
    async graphql(query, { input }) {
      const ref = `refs/heads/${input.branch.branchName}`;
      assert.equal(git('rev-parse', ref), input.expectedHeadOid);
      const env = { ...process.env, GIT_INDEX_FILE: path.join(dir, 'api-index') };
      const apiGit = (args, inputText) => execFileSync('git', args, {
        encoding: 'utf8', env, input: inputText,
      }).trim();
      apiGit(['read-tree', input.expectedHeadOid]);
      for (const file of input.fileChanges.additions) {
        const blob = apiGit(['hash-object', '-w', '--stdin'], Buffer.from(file.contents, 'base64'));
        apiGit(['update-index', '--add', '--cacheinfo', '100644', blob, file.path]);
      }
      for (const file of input.fileChanges.deletions) {
        apiGit(['update-index', '--force-remove', file.path]);
      }
      const tree = apiGit(['write-tree']);
      const sha = apiGit(['commit-tree', tree, '-p', input.expectedHeadOid], input.message.headline);
      apiGit(['update-ref', ref, sha, input.expectedHeadOid]);
      commits.push(input);
      return { createCommitOnBranch: { commit: { url: 'local-test', signature: { isValid: true } } } };
    },
    async paginate() { return pulls.filter((pr) => pr.state === 'open'); },
    rest: {
      git: { async createRef({ ref, sha }) { git('update-ref', ref, sha); } },
      pulls: {
        list() {},
        async create({ head }) {
          pulls.push({ state: 'open', head: { ref: head, repo: { full_name: 'test/site' } } });
        },
      },
    },
  };
  const collect = async (sample) => {
    git('restore', '--source=stats-data', '--worktree', '--', 'data');
    fs.appendFileSync('data/counts.csv', sample + '\n');
    await createSignedCommit({ github, context, core, exec, branchName: 'stats-data', baseRef: 'stats-data' });
  };
  const publish = () => publishStatistics({ github, context, core, exec });

  try {
    process.chdir(dir);
    git('init', '-b', 'main');
    git('config', 'user.name', 'Test');
    git('config', 'user.email', 'test@example.invalid');
    git('config', 'commit.gpgsign', 'false');
    fs.mkdirSync('data');
    fs.writeFileSync('data/counts.csv', 'day,total\n0,10\n');
    fs.writeFileSync('collector.js', 'old code');
    git('add', '.');
    git('commit', '-m', 'initial');
    git('branch', 'stats-data');
    fs.writeFileSync('collector.js', 'new collection code');
    git('add', '.');
    git('commit', '-m', 'update main code');

    await publish();
    assert.equal(pulls.length, 0, 'no PR when data matches main');
    await collect('1,20');
    git('restore', '--source=main', '--staged', '--worktree', '--', 'data');
    await collect('2,30');
    assert.equal(git('show', 'stats-data:data/counts.csv'), 'day,total\n0,10\n1,20\n2,30');
    assert.equal(git('show', 'stats-data:collector.js'), 'old code', 'collection changes only data');
    assert.ok(commits.every((c) => c.fileChanges.additions.every((f) => f.path.startsWith('data/'))));
    assert.equal(git('diff', '--', 'data'), '', 'API commit leaves no unstaged data changes');
    assert.notEqual(git('diff', '--cached', 'HEAD', '--', 'data'), '', 'collected data is still staged against main');
    assert.notEqual(git('diff', 'HEAD', '--', 'data'), '', 'HEAD comparison includes staged data');
    await publish();
    assert.equal(pulls.length, 1, 'publish creates a PR even when all changes are staged');
    const firstBranch = pulls[0].head.ref;
    assert.equal(git('show', `${firstBranch}:collector.js`), 'new collection code');

    await collect('3,40');
    await publish();
    assert.equal(pulls.length, 1, 'pending PR blocks duplicate publication');
    assert.ok(!git('show', `${firstBranch}:data/counts.csv`).includes('3,40'), 'PR stays frozen');

    git('restore', `--source=${firstBranch}`, '--staged', '--worktree', '--', 'data');
    git('commit', '-m', 'squash weekly publication');
    git('branch', '-D', firstBranch);
    pulls[0].state = 'closed';
    context.runId = 2;
    await collect('4,50');
    await publish();
    assert.equal(pulls.length, 2);
    const secondBranch = pulls[1].head.ref;
    assert.equal(git('show', `${secondBranch}:data/counts.csv`), 'day,total\n0,10\n1,20\n2,30\n3,40\n4,50');
    assert.equal(git('rev-parse', `${secondBranch}^`), git('rev-parse', 'main'));

    const count = commits.length;
    await createSignedCommit({ github, context, core, exec, branchName: 'stats-data', baseRef: 'stats-data' });
    assert.equal(commits.length, count, 'same data does not create another collection commit');
  } finally {
    process.chdir(originalDir);
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
