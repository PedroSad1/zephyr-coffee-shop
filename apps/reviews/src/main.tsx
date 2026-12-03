// Standalone page for working on the remote alone: http://localhost:8103/product/<id>
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import ProductReviews from './app/ProductReviews';

const container = document.getElementById('root');
if (!container) throw new Error('#root element not found');

createRoot(container).render(
  <StrictMode>
    <BrowserRouter>
      <main className="mx-auto max-w-3xl p-8">
        <Routes>
          <Route path="/product/:id" element={<ProductReviews />} />
          <Route
            path="*"
            element={<p>Open /product/ethiopia-yirgacheffe to see reviews.</p>}
          />
        </Routes>
      </main>
    </BrowserRouter>
  </StrictMode>,
);
