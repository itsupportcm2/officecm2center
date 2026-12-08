import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App'
import { ErrorBoundary } from './components/ErrorBoundary'
import { StockProvider } from './store/StockContext'
import { RenewalProvider } from './store/RenewalContext'
import { AuthProvider } from './store/AuthContext'
import { AuditProvider } from './store/AuditContext'
import { PurchaseProvider } from './store/PurchaseContext'
import { IssueRequestProvider } from './store/IssueRequestContext'
import './index.css'
import './styles/migrant.css'
import './styles/print.css'
import './styles/dark-mode.css'
import './styles/themes-2026.css'
import './styles/ui-pro-max.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode><ErrorBoundary><BrowserRouter><AuthProvider><AuditProvider><StockProvider><IssueRequestProvider><RenewalProvider><PurchaseProvider><App /></PurchaseProvider></RenewalProvider></IssueRequestProvider></StockProvider></AuditProvider></AuthProvider></BrowserRouter></ErrorBoundary></StrictMode>,
)
