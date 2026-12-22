import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App.jsx'
import { AuthProvider } from './auth.jsx'
import { DialogHost } from './components/Dialog.jsx'
import { ToastHost } from './components/Toast.jsx'
import './index.css'
import './pages.css'
import './store.css'
import './admin.css'
import './loader.css'
import './ui.css'

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <App />
        <DialogHost />
        <ToastHost />
      </AuthProvider>
    </BrowserRouter>
  </React.StrictMode>
)
