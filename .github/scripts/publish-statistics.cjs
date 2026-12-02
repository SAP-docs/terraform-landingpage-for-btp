// SPDX-FileCopyrightText: 2026 SAP SE or an SAP affiliate company and terraform-landingpage-for-btp contributors
//
// SPDX-License-Identifier: CC-BY-4.0

const createSignedCommit = require('./create-signed-commit.cjs');

module.exports = async ({ github, context, core, exec }) => {
  const openPulls = await github.paginate(github.rest.pulls.list, {
    ...context.repo, state: 'open', base: 'main', per_page: 100,
  });
  if (openPulls.some((pr) =>
    pr.head.repo?.full_name === `${context.repo.owner}/${context.repo.repo}` &&
    pr.head.ref.startsWith('stats-weekly-'))) {
    core.info('A statistics PR is still open; daily collection remains on stats-data.');
    return;
  }

  // HEAD is main. This includes staged data; the API commit leaves local HEAD
  // unchanged and the fetched stats-data ref still points to the previous run.
  const diff = await exec.getExecOutput('git', ['diff', 'HEAD', '--', 'data'], { silent: true });
  if (!diff.stdout.trim()) {
    core.info('Statistics data already matches main; nothing to publish.');
    return;
  }

  // Each PR starts from main, so merge, squash, rebase, or deleting the PR
  // branch cannot affect the independently accumulated daily history.
  const head = await exec.getExecOutput('git', ['rev-parse', 'HEAD'], { silent: true });
  const branchName = `stats-weekly-${context.runId}-${process.env.GITHUB_RUN_ATTEMPT || '1'}`;
  await github.rest.git.createRef({
    ...context.repo, ref: `refs/heads/${branchName}`, sha: head.stdout.trim(),
  });
  await createSignedCommit({ github, context, core, exec, branchName });
  await github.rest.pulls.create({
    ...context.repo, base: 'main', head: branchName,
    title: 'chore: publish weekly statistics',
    body: 'Daily download/usage snapshots accumulated on `stats-data`. Merging this weekly snapshot publishes them on the website. Daily collection continues independently while this PR is open.',
  });
};
