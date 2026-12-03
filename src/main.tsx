import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Link, Route, Routes, useParams } from 'react-router-dom'
import { ProductCard, ProductImage } from '@/components/commerce/ProductCard'
import { Price } from '@/components/commerce/Price'
import { Button } from '@/components/ui/Button'
import { products, getVendor } from '@/data/catalog'
import { AppStateProvider, useApp, useLocaleText } from '@/store/AppState'
import { ProtectionCard } from '@/components/payments/ProtectionCard'
import '@/styles/index.css'

function Marketplace() {
  const { cart } = useApp()

  return (
    <div className="min-h-dvh bg-canvas">
      <header className="border-b border-line bg-surface">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4">
          <Link to="/" className="font-display text-xl font-extrabold tracking-tight text-primary">
            DUKASURE
          </Link>
          <span className="text-sm text-muted">Cart ({cart.reduce((sum, line) => sum + line.quantity, 0)})</span>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-8">
        <section className="mb-8 grid gap-6 md:grid-cols-[1fr_20rem] md:items-center">
          <div>
            <p className="text-sm font-medium text-primary">Shop with confidence</p>
            <h1 className="mt-2 font-display text-3xl font-extrabold tracking-tight sm:text-4xl">
              Good finds. Protected payments.
            </h1>
            <p className="mt-3 max-w-xl leading-7 text-muted">
              Discover products from local sellers. Your payment stays protected while your order is on its way.
            </p>
          </div>
          <ProtectionCard compact />
        </section>
        <section aria-labelledby="products-heading">
          <h2 id="products-heading" className="mb-4 font-display text-xl font-bold">
            Explore products
          </h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-5 lg:grid-cols-4">
            {products.map((product) => <ProductCard key={product.id} product={product} />)}
          </div>
        </section>
      </main>
    </div>
  )
}

function ProductDetails() {
  const { productId } = useParams()
  const product = products.find((item) => item.id === productId)
  const { addToCart } = useApp()
  const text = useLocaleText()

  if (!product) {
    return (
      <main className="mx-auto max-w-2xl px-4 py-16 text-center">
        <h1 className="font-display text-2xl font-bold">Product not found</h1>
        <Link to="/" className="mt-4 inline-block text-primary underline">Back to products</Link>
      </main>
    )
  }

  const vendor = getVendor(product.vendorId)

  return (
    <main className="mx-auto grid max-w-4xl gap-8 px-4 py-8 sm:grid-cols-2">
      <ProductImage src={product.image} alt={text(product.name)} />
      <section>
        <Link to="/" className="text-sm text-primary underline">Back to products</Link>
        <h1 className="mt-4 font-display text-2xl font-bold">{text(product.name)}</h1>
        <div className="mt-2"><Price amount={product.priceKes} size="lg" /></div>
        {vendor ? <p className="mt-3 text-sm text-muted">Sold by {vendor.name}</p> : null}
        <p className="mt-5 leading-7 text-muted">{text(product.description)}</p>
        <Button className="mt-6 w-full" onClick={() => addToCart(product.id)}>Add to cart</Button>
      </section>
    </main>
  )
}

function App() {
  return (
    <AppStateProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Marketplace />} />
          <Route path="/products/:productId" element={<ProductDetails />} />
          <Route path="*" element={<Marketplace />} />
        </Routes>
      </BrowserRouter>
    </AppStateProvider>
  )
}

const rootElement = document.getElementById('root')

if (!rootElement) {
  throw new Error('Missing root element')
}

createRoot(rootElement).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
