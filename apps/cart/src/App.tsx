// Exposed by the federation plugin as 'cart/App'.
// Consumers render it lazily via `lazyProvider('cart', 'App')`.
export function App() {
  return (
    <section data-testid="cart">
      <h1>Hello from cart</h1>
    </section>
  );
}

export default App;
