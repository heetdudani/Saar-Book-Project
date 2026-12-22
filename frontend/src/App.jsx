import { useEffect } from 'react'
import { Route, Routes, useLocation } from 'react-router-dom'
import Navbar from './components/Navbar.jsx'
import Footer from './components/Footer.jsx'
import { PageLoader } from './components/BookLoader.jsx'

import Store from './pages/Store.jsx'
import ProductPage from './pages/ProductPage.jsx'
import Checkout from './pages/Checkout.jsx'
import OrderPage from './pages/OrderPage.jsx'
import Account from './pages/Account.jsx'
import Play from './pages/Play.jsx'
import About from './pages/About.jsx'
import Contact from './pages/Contact.jsx'
import Legal from './pages/Legal.jsx'
import NotFound from './pages/NotFound.jsx'

import AdminLayout from './pages/admin/AdminLayout.jsx'
import Dashboard from './pages/admin/Dashboard.jsx'
import Products from './pages/admin/Products.jsx'
import ProductEditor from './pages/admin/ProductEditor.jsx'
import Keys from './pages/admin/Keys.jsx'
import Orders from './pages/admin/Orders.jsx'
import Users from './pages/admin/Users.jsx'
import Settings from './pages/admin/Settings.jsx'
import Messages from './pages/admin/Messages.jsx'

function ScrollManager() {
  const { pathname, hash } = useLocation()
  useEffect(() => {
    if (hash) {
      const t = setTimeout(() => document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: 'smooth' }), 120)
      return () => clearTimeout(t)
    }
    window.scrollTo(0, 0)
  }, [pathname, hash])
  return null
}

export default function App() {
  const { pathname } = useLocation()

  // The admin panel has its own layout (no store header/footer)
  if (pathname.startsWith('/admin')) {
    return (
      <>
        <PageLoader />
        <ScrollManager />
        <Routes>
          <Route path="/admin" element={<AdminLayout />}>
            <Route index element={<Dashboard />} />
            <Route path="products" element={<Products />} />
            <Route path="products/:id" element={<ProductEditor />} />
            <Route path="keys" element={<Keys />} />
            <Route path="orders" element={<Orders />} />
            <Route path="users" element={<Users />} />
            <Route path="messages" element={<Messages />} />
            <Route path="settings" element={<Settings />} />
          </Route>
          <Route path="*" element={<NotFound />} />
        </Routes>
      </>
    )
  }

  return (
    <>
      <a href="#main" className="skip-link">Skip to content</a>
      <PageLoader />
      <ScrollManager />
      <Navbar />
      <main id="main">
        <Routes>
          <Route path="/" element={<Store />} />
          <Route path="/software/:slug" element={<ProductPage />} />
          <Route path="/checkout/:slug" element={<Checkout />} />
          <Route path="/orders/:ref" element={<OrderPage />} />
          <Route path="/account" element={<Account />} />
          <Route path="/play/:slug" element={<Play />} />
          <Route path="/about-us" element={<About />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="/privacy-policy" element={<Legal page="privacy" />} />
          <Route path="/terms-condition" element={<Legal page="terms" />} />
          <Route path="/refund-return-policy" element={<Legal page="refund" />} />
          <Route path="/disclaimer" element={<Legal page="disclaimer" />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
      <Footer />
    </>
  )
}
