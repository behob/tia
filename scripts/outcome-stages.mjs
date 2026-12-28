// Only persist stage names and bounded results. Browser exceptions may include private URLs.
export async function runStages(verify, checks, save) {
  const stages = {};
  let stable = true;
  async function run(name, check) {
    try {
      stages[name] = check ? ((await check()) === false ? 'skipped' : 'pass') : 'skipped';
    } catch {
      stages[name] = 'fail';
    }
    console.log(name, stages[name]);
    save(stages);
    return stages[name] === 'pass';
  }
  try {
    stable = await run('initialRevision', verify);
    for (const [name, check] of Object.entries(checks)) {
      if (stable && !(await run(name, check))) {
        stable = await run(name + 'Revision', verify);
      } else if (!stable) await run(name);
    }
  } finally {
    stable = (await run('finalRevision', verify)) && stable;
  }
  return stable && Object.values(stages).every((value) => value === 'pass');
}
