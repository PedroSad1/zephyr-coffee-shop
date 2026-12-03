export interface Review {
  author: string;
  /** Whole stars, 1–5. */
  rating: number;
  text: string;
}

/**
 * Static demo reviews, keyed by product id. They belong to this remote only: the
 * catalog never sees them, and the shell only decides where they are rendered.
 */
const REVIEWS: Record<string, Review[]> = {
  'ethiopia-yirgacheffe': [
    {
      author: 'Marta',
      rating: 5,
      text: 'Like drinking jasmine tea with a citrus finish.',
    },
    {
      author: 'Leo',
      rating: 4,
      text: 'Bright and clean as a pour-over. A bit thin as espresso.',
    },
  ],
  'kenya-nyeri-aa': [
    {
      author: 'Ana',
      rating: 5,
      text: 'The blackcurrant is real. My favourite light roast.',
    },
  ],
  'colombia-huila': [
    {
      author: 'Jon',
      rating: 4,
      text: 'Sweet and balanced, an easy everyday cup.',
    },
    {
      author: 'Bea',
      rating: 4,
      text: 'Caramel notes come through nicely in the French press.',
    },
  ],
  'brazil-cerrado': [
    {
      author: 'Rui',
      rating: 4,
      text: 'Nutty and chocolatey, great with milk.',
    },
  ],
  'house-espresso': [
    {
      author: 'Sam',
      rating: 5,
      text: 'Thick crema and no bitterness. Dialled in on the first try.',
    },
    {
      author: 'Ines',
      rating: 4,
      text: 'Strong and round; works well in flat whites.',
    },
    {
      author: 'Tom',
      rating: 3,
      text: 'A little too dark for me, but well made.',
    },
  ],
  'sumatra-mandheling': [
    {
      author: 'Lia',
      rating: 4,
      text: 'Earthy and heavy, exactly what I wanted for cold brew.',
    },
  ],
};

export function reviewsFor(productId: string): Review[] {
  return REVIEWS[productId] ?? [];
}

/** Mean rating rounded to one decimal place, or undefined without reviews. */
export function averageRating(reviews: Review[]): number | undefined {
  if (reviews.length === 0) return undefined;
  const total = reviews.reduce((sum, review) => sum + review.rating, 0);
  return Math.round((total / reviews.length) * 10) / 10;
}
