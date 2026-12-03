import { BrowserRouter } from 'react-router-dom';
import CheckoutPage from './app/CheckoutPage';

/**
 * Standalone development harness: runs the checkout remote on its own. Without the
 * cart remote nothing answers `cart:sync-request`, so it shows its "connecting" state.
 */
export function App() {
  return (
    <BrowserRouter>
      <main className="p-6">
        <CheckoutPage />
      </main>
    </BrowserRouter>
  );
}

export default App;
