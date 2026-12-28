// Pair by original position. Removing a bad reference must never shift another line's count.
export function parseSelection(params: URLSearchParams, key: 'board' | 'compare' | 'designs' | 'ref') {
  const limit = key === 'compare' ? 3 : key === 'ref' ? 1 : 12;
  const countKey = key === 'ref' ? 'quantity' : 'qty';
  const ids: string[] = [];
  const amounts: number[] = [];
  const issues: string[] = [];
  const keys = key === 'board' || key === 'compare' ? ['board', 'compare'] : ['designs', 'ref'];
  if (
    keys.reduce((n, k) => n + params.getAll(k).length, 0) !== 1 ||
    params.getAll(countKey).length > 1 ||
    params.has(countKey === 'qty' ? 'quantity' : 'qty')
  ) {
    return { ids, amounts, issue: 'Ambiguous selection. Request a new link or start over.' };
  }
  const raw = params.get(key) ?? '';
  const refs = key === 'ref' ? [raw.startsWith('TIA-') ? raw.slice(4) : ''] : raw.split(',');
  const counts = params.get(countKey)?.split(',');
  const seen = new Set<string>();
  const duplicates = new Set<string>();
  for (const id of refs) {
    if (seen.has(id)) duplicates.add(id);
    seen.add(id);
  }
  for (const [i, id] of refs.slice(0, limit).entries()) {
    const count = counts ? counts[i] : '1';
    const line = 'Line ' + (i + 1);
    if (!/^[a-z0-9-]{1,80}$/.test(id)) issues.push(line + ' has an invalid reference.');
    else if (duplicates.has(id)) issues.push(line + ' repeats TIA-' + id + '.');
    else if (!count || !/^(?:[1-9]\d?|100)$/.test(count))
      issues.push(line + ' (TIA-' + id + ') needs a quantity from 1 to 100.');
    else {
      ids.push(id);
      amounts.push(Number(count));
    }
  }
  if (refs.length > limit) issues.push('Lines after ' + limit + ' exceed the selection limit.');
  if (counts && counts.length > refs.length) issues.push('Extra quantities start at line ' + (refs.length + 1) + '.');
  return { ids, amounts, issue: issues.join(' ') };
}
