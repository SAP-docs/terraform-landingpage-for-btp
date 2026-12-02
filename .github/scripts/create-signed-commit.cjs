const { execFileSync } = require('node:child_process');

// The GitHub client and Actions Toolkit packages are supplied by actions/github-script.
// baseRef must resolve to the target branch's current head. This lets collection
// run using main's code while writing only data onto a separate branch.
module.exports = async ({ github, context, core, exec, branchName, baseRef = 'HEAD' }) => {
  branchName = branchName || (context.ref.startsWith('refs/heads/') ? context.ref.slice('refs/heads/'.length) : null);
  if (!branchName) {
    throw new Error('Signed data updates require a branch name.');
  }

  const git = async (...args) => (await exec.getExecOutput('git', args, { silent: true })).stdout;

  await git('add', '-A', '--', 'data');
  const changes = await git('diff', '--cached', '--name-status', '--no-renames', '-z', baseRef, '--', 'data');
  if (changes.length === 0) {
    core.info('No changes to commit.');
    core.setOutput('committed', 'false');
    return;
  }

  const entries = changes.split('\0');
  const additions = [];
  const deletions = [];
  for (let index = 0; index < entries.length - 1; index += 2) {
    const [status, path] = entries.slice(index, index + 2);
    if (status === 'D') {
      deletions.push({ path });
    } else if (status === 'A' || status === 'M') {
      // Read raw bytes: getExecOutput decodes stdout as text and would corrupt PNGs.
      const contents = execFileSync('git', ['show', `:${path}`], { maxBuffer: 100 * 1024 * 1024 });
      additions.push({ path, contents: contents.toString('base64') });
    } else {
      throw new Error(`Unsupported change ${status}: ${path}`);
    }
  }

  // A concurrent branch update fails this request; there is no automatic rebase/retry.
  // Start a new workflow_dispatch run to check out the latest HEAD and regenerate data.
  const expectedHeadOid = (await git('rev-parse', baseRef)).trim();
  const input = {
    branch: {
      repositoryNameWithOwner: `${context.repo.owner}/${context.repo.repo}`,
      branchName,
    },
    expectedHeadOid,
    message: { headline: '[tf_btp bot] Update statistics data' },
    // Full data files are base64 encoded into one request. Growing history
    // can exceed GitHub/GHES request-size limits.
    fileChanges: { additions, deletions },
  };

  // GitHub signs this commit as github-actions[bot]; omit custom identity and signature.
  const payloadBytes = JSON.stringify(input).length;
  core.info(`Commit payload: ${additions.length} additions, ${deletions.length} deletions, ~${(payloadBytes / 1024 / 1024).toFixed(1)} MiB (GitHub rejects oversized requests).`);
  const result = await github.graphql(
    `mutation($input: CreateCommitOnBranchInput!) {
      createCommitOnBranch(input: $input) {
        commit { url signature { isValid } }
      }
    }`,
    { input, request: { timeout: 120000 } },
  );
  const commit = result.createCommitOnBranch.commit;
  if (!commit.signature?.isValid) {
    throw new Error(`Commit signature is not verified: ${commit.url}`);
  }
  core.info(`Created verified signed commit: ${commit.url}`);
  core.setOutput('committed', 'true');
};
