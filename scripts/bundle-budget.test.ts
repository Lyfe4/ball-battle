import { describe, expect, it } from 'vitest';
import { BUDGET, budgetProblems, firstScriptOf, firstStylesOf } from './bundle-budget.ts';

/** Text that gzips to about `bytes`: random letters barely compress. */
function noise(bytes: number): string {
  let seed = 7;
  let text = '';
  while (text.length < bytes) {
    seed = (seed * 16807) % 2147483647;
    text += String.fromCharCode(33 + (seed % 90));
  }
  return text;
}

describe('the bundle budget', () => {
  it('passes a build inside it and names each kind over it, by how much', () => {
    expect(budgetProblems([{ name: 'assets/main.js', text: noise(10_000) }])).toStrictEqual([]);
    const over = budgetProblems([
      { name: 'assets/main.js', text: noise(BUDGET.scripts * 1.5) },
      { name: 'assets/main.css', text: noise(BUDGET.styles * 1.5) },
      { name: 'index.html', text: noise(BUDGET.scripts * 2) },
    ]);
    expect(over).toHaveLength(2);
    expect(over[0]).toMatch(/^scripts are \d+\.\d kB gzipped, over the 231\.0 kB budget$/);
    expect(over[1]).toMatch(/^stylesheets are .* over the 30\.0 kB budget$/);
  });

  it('holds the first script, the one index.html loads, to a budget of its own', () => {
    const page = {
      name: 'index.html',
      text: '<script type="module" crossorigin src="/assets/main-Ab1.js"></script>',
    };
    const chunk = { name: 'assets/online-mount-Cd2.js', text: noise(5_000) };
    // Windows' separator, as check-bundle.ts names the files there.
    const small = { name: 'assets\\main-Ab1.js', text: noise(BUDGET.firstScript * 0.5) };
    expect(firstScriptOf([page, chunk, small])).toBe(small);
    expect(budgetProblems([page, chunk, small])).toStrictEqual([]);
    const big = { name: 'assets/main-Ab1.js', text: noise(BUDGET.firstScript * 1.4) };
    const over = budgetProblems([page, chunk, big]);
    expect(over).toHaveLength(1);
    expect(over[0]).toMatch(/^the first script is .* over its 106\.0 kB budget$/);
  });

  it('holds the stylesheet index.html links to a budget of its own', () => {
    const page = {
      name: 'index.html',
      text: '<link rel="stylesheet" crossorigin href="/assets/main-Ab1.css">',
    };
    const chunk = { name: 'assets/series-Cd2.css', text: noise(5_000) };
    const small = { name: 'assets\\main-Ab1.css', text: noise(BUDGET.firstStyles * 0.5) };
    expect(firstStylesOf([page, chunk, small])).toBe(small);
    expect(budgetProblems([page, chunk, small])).toStrictEqual([]);
    const big = { name: 'assets/main-Ab1.css', text: noise(BUDGET.firstStyles * 1.4) };
    const over = budgetProblems([page, chunk, big]);
    expect(over).toHaveLength(1);
    expect(over[0]).toMatch(/^the first stylesheet is .* over its 19\.5 kB budget$/);
  });

  it('fails a page that loads more at start than its own script and stylesheet', () => {
    const page = (text: string) => ({ name: 'index.html', text });
    const legal = (text: string) => ({ name: 'privacy.html', text });
    const script = '<script type="module" crossorigin src="/assets/main-Ab1.js"></script>';
    const style = '<link rel="stylesheet" crossorigin href="/assets/legal-Ef3.css">';
    expect(budgetProblems([page(script), legal(style)])).toStrictEqual([]);
    const preload = '<link rel="modulepreload" crossorigin href="/assets/dom-Gh4.js">';
    expect(budgetProblems([page(script + preload), legal(style + script)])).toStrictEqual([
      'index.html preloads a chunk at start',
      'privacy.html loads a script',
    ]);
  });
});
