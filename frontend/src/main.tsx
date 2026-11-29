import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { App } from './App';
import { ApplicationErrorBoundary } from './components/ApplicationErrorBoundary';
import { AuthenticationProvider } from './context/AuthenticationContext';
import { initializeBrowserErrorMonitoring } from './monitoring/errorMonitoring';
import './styles/applicationStyles.css';

void initializeBrowserErrorMonitoring();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ApplicationErrorBoundary>
      <BrowserRouter>
        <AuthenticationProvider>
          <App />
        </AuthenticationProvider>
      </BrowserRouter>
    </ApplicationErrorBoundary>
  </StrictMode>,
);
