if (process.env.GITHUB_ACTIONS !== 'true') throw Error('HOSTED_RUNNER_REQUIRED');
if (process.env.GITHUB_EVENT_NAME !== 'workflow_dispatch') throw Error('EXPLICIT_DISPATCH_REQUIRED');
if (process.env.DIGITAP_HOSTED_RUNNER !== '1') throw Error('HOSTED_MODE_REQUIRED');
if (process.env.DIGITAP_ALE_LOGO !== 'enabled') throw Error('LOGO_MODE_REQUIRED');
if (process.env.DIGITAP_LOGO_PNG_B64 || process.env.DIGITAP_LOGO_PNG_FILE) {
  throw Error('PNG_BYTES_MUST_COME_FROM_SERVER_CUSTODY');
}
console.log(JSON.stringify({ hosted: true, executor: 'PNG', inference: false,
      mode: 'preflight', execution: 'not-run', build: 'not-run', receipt: 'not-run' }));