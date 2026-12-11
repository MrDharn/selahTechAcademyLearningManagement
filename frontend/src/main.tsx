import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { App } from './App';
import { ApplicationErrorBoundary } from './components/ApplicationErrorBoundary';
import { ThemeProvider } from './context/ThemeContext';
import { AuthenticationProvider } from './context/AuthenticationContext';
import { NotificationProvider } from './context/NotificationContext';
import { initializeBrowserErrorMonitoring } from './monitoring/errorMonitoring';
import './styles/applicationStyles.css';
import './styles/designSystem.css'; // must stay last: it restyles everything above

void initializeBrowserErrorMonitoring();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ApplicationErrorBoundary>
      <ThemeProvider>
        <BrowserRouter>
          <AuthenticationProvider>
            <NotificationProvider>
              <App />
            </NotificationProvider>
          </AuthenticationProvider>
        </BrowserRouter>
      </ThemeProvider>
    </ApplicationErrorBoundary>
  </StrictMode>,
);
