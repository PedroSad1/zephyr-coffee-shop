import { BrowserRouter } from 'react-router-dom';
import CartPage from './app/CartPage';
import CartRuntime from './app/CartRuntime';

/** Standalone development harness: runs the cart remote on its own, without the shell. */
export function App() {
  return (
    <BrowserRouter>
      <CartRuntime />
      <main className="p-6">
        <CartPage />
      </main>
    </BrowserRouter>
  );
}

export default App;
