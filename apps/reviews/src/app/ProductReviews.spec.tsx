import { render, screen, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import ProductReviews from './ProductReviews';

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/product/:id" element={<ProductReviews />} />
      </Routes>
    </MemoryRouter>,
  );
}

describe('ProductReviews', () => {
  it('lists the reviews of the product in the URL with their average', () => {
    renderAt('/product/ethiopia-yirgacheffe');

    const section = screen.getByRole('region', { name: 'Customer reviews' });
    expect(within(section).getAllByRole('article').length).toBeGreaterThan(0);
    expect(
      within(section).getByText('4.5 out of 5 · 2 reviews'),
    ).toBeInTheDocument();
  });

  it('says so when a product has no reviews yet', () => {
    renderAt('/product/decaf-mexico');

    expect(screen.getByText('No reviews yet.')).toBeInTheDocument();
    expect(screen.queryByRole('article')).not.toBeInTheDocument();
  });

  it('renders nothing for a product that does not exist', () => {
    const { container } = renderAt('/product/does-not-exist');
    expect(container).toBeEmptyDOMElement();
  });
});
