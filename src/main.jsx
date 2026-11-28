import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import App from './App'
import ErrorBoundary from './components/ErrorBoundary'
import './index.css'

// Vite's BASE_URL already includes a trailing slash; BrowserRouter needs one
// without it (or '/' for a root deployment).
const basename = import.meta.env.BASE_URL.replace(/\/$/, '') || '/'

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <ErrorBoundary>
      <BrowserRouter basename={basename}>
        <App />
        <Toaster
          position="bottom-right"
          toastOptions={{
            className: 'toast-box',
            style: {
              background: '#15151f',
              color: '#e9e9f2',
              border: '1px solid rgba(255,255,255,.1)',
              borderRadius: '12px',
              fontSize: '13px',
            },
            success: { iconTheme: { primary: '#a78bfa', secondary: '#15151f' } },
          }}
        />
      </BrowserRouter>
    </ErrorBoundary>
  </React.StrictMode>
)
