import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import StarCursor from './components/StarCursor.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
    <StarCursor />
  </StrictMode>,
)
