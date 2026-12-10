import { listExpensesSchema } from './expenses.schemas.js';

describe('listExpensesSchema', () => {
  it('splits categories by comma, trims and dedupes them', () => {
    const query = listExpensesSchema.parse({ category: 'groceries, cafe,,groceries' });
    expect(query.category).toEqual(['groceries', 'cafe']);
  });

  it('treats an empty category as no filter', () => {
    expect(listExpensesSchema.parse({ category: '' }).category).toEqual([]);
    expect(listExpensesSchema.parse({}).category).toBeUndefined();
  });
});
