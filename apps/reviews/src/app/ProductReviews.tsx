import '../styles.css';
import { announceVersion, currentAppVersion } from '@coffee/contracts';
import { findProduct } from '@coffee/data';
import { useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { averageRating, reviewsFor } from './reviews';

function Stars({ rating }: { rating: number }) {
  return (
    <span aria-hidden="true" className="text-amber-500">
      {'★'.repeat(rating)}
      <span className="text-stone-300">{'★'.repeat(5 - rating)}</span>
    </span>
  );
}

/** Reviews of the product in the current route. Exposed to the shell as `reviews/ProductReviews`. */
export default function ProductReviews() {
  const { id = '' } = useParams();
  const reviews = reviewsFor(id);
  const average = averageRating(reviews);

  // Vite bundles locate themselves through import.meta.url (no webpack public path).
  useEffect(() => announceVersion(currentAppVersion(import.meta.url)), []);

  // The catalog already explains an unknown product; nothing to review.
  if (!findProduct(id)) return null;

  return (
    <section
      aria-labelledby="reviews-heading"
      className="mt-12 border-t border-stone-200 pt-8"
    >
      <div className="flex items-baseline justify-between gap-4">
        <h2 id="reviews-heading" className="text-xl font-semibold">
          Customer reviews
        </h2>
        {average !== undefined && (
          <p className="text-sm text-stone-600">
            {average} out of 5 · {reviews.length}{' '}
            {reviews.length === 1 ? 'review' : 'reviews'}
          </p>
        )}
      </div>
      {reviews.length === 0 ? (
        <p className="mt-4 text-stone-500">No reviews yet.</p>
      ) : (
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          {reviews.map((review) => (
            <article
              key={review.author}
              className="rounded-xl border border-stone-200 bg-white p-4"
            >
              <p className="flex items-center justify-between text-sm">
                <span className="font-medium">{review.author}</span>
                <Stars rating={review.rating} />
                <span className="sr-only">{review.rating} out of 5 stars</span>
              </p>
              <p className="mt-2 text-stone-700">{review.text}</p>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
