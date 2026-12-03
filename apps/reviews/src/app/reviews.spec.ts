import { averageRating, reviewsFor } from './reviews';

describe('reviews data', () => {
  it('returns no reviews for an unknown product', () => {
    expect(reviewsFor('unknown')).toEqual([]);
  });

  it('averages ratings to one decimal place', () => {
    expect(
      averageRating([
        { author: 'a', rating: 5, text: '' },
        { author: 'b', rating: 4, text: '' },
        { author: 'c', rating: 4, text: '' },
      ]),
    ).toBe(4.3);
  });

  it('has no average without reviews', () => {
    expect(averageRating([])).toBeUndefined();
  });
});
