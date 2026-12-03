import { BrowserRouter, Route, Routes } from 'react-router-dom';
import CatalogPage from './app/CatalogPage';
import ProductPage from './app/ProductPage';

/** Standalone development harness: runs the catalog remote on its own, without the shell. */
export function App() {
  return (
    <BrowserRouter>
      <main className="p-6">
        <Routes>
          <Route path="/" element={<CatalogPage />} />
          <Route path="/product/:id" element={<ProductPage />} />
        </Routes>
      </main>
    </BrowserRouter>
  );
}

export default App;
