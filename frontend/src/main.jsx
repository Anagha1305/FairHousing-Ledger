import { Component, StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import './index.css'
import App from './App.jsx'
import { AuthProvider } from './context/AuthContext.jsx'

class AppErrorBoundary extends Component {
  state = { error: null }

  static getDerivedStateFromError(error) {
    return { error }
  }

  componentDidCatch(error, info) {
    console.error('FairHousing Ledger render error:', error, info.componentStack)
  }

  render() {
    if (this.state.error) {
      return (
        <main style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', padding: 24, background: '#f7faf6', color: '#123d2b', fontFamily: 'system-ui, sans-serif' }}>
          <section style={{ width: 'min(100%, 620px)', border: '1px solid #cbd5e1', borderRadius: 20, background: 'white', padding: 28, boxShadow: '0 16px 50px rgba(15, 23, 42, .10)' }}>
            <img src="/fairhousing-ledger-mark.png" alt="FairHousing Ledger" style={{ width: 56, height: 56, objectFit: 'cover', borderRadius: 14 }} />
            <h1 style={{ margin: '18px 0 8px', fontSize: 24 }}>FairHousing Ledger couldn’t load this page</h1>
            <p style={{ margin: 0, color: '#475569' }}>A page error occurred. The message below can help identify the cause.</p>
            <pre style={{ marginTop: 16, padding: 14, overflowX: 'auto', whiteSpace: 'pre-wrap', overflowWrap: 'anywhere', borderRadius: 12, background: '#f1f5f9', color: '#334155', fontSize: 13 }}>{String(this.state.error.message || this.state.error)}</pre>
            <button type="button" onClick={() => window.location.reload()} style={{ marginTop: 8, border: 0, borderRadius: 10, background: '#065f46', color: 'white', padding: '11px 16px', fontWeight: 700, cursor: 'pointer' }}>Reload page</button>
          </section>
        </main>
      )
    }
    return this.props.children
  }
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <AppErrorBoundary>
      <BrowserRouter>
        <AuthProvider>
          <App />
        </AuthProvider>
      </BrowserRouter>
    </AppErrorBoundary>
  </StrictMode>,
)
