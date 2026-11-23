import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import App from './App'
import './index.css'

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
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
  </React.StrictMode>
)
