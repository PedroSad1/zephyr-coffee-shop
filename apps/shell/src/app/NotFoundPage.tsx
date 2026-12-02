import { Link } from 'react-router-dom';

export function NotFoundPage() {
  return (
    <section className="py-12 text-center">
      <h1 className="text-2xl font-semibold">Page not found</h1>
      <Link
        to="/"
        className="mt-6 inline-block font-medium text-amber-800 underline"
      >
        Back to the shop
      </Link>
    </section>
  );
}
