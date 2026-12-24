import { runInNewContext } from 'node:vm';

/**
 * Returns, for each file, the indexes of the lines matching `pattern`.
 *
 * The pattern comes from the caller, and some patterns backtrack for minutes.
 * Running the search in a VM context lets Node interrupt it: this throws if the
 * whole search takes longer than `timeoutMs`.
 */
export function findMatchingLines(
  pattern: string,
  files: readonly (readonly string[])[],
  timeoutMs: number,
): number[][] {
  return runInNewContext(
    `const re = new RegExp(pattern, 'i');
     files.map((lines) => {
       const hits = [];
       for (let i = 0; i < lines.length; i++) if (re.test(lines[i])) hits.push(i);
       return hits;
     });`,
    { pattern, files },
    { timeout: timeoutMs },
  ) as number[][];
}
