import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App.jsx';
import { FleetProvider } from './context/FleetContext.jsx';
import { ToastProvider } from './components/ui/Toast.jsx';
import './styles/global.css';

// Entry point. Providers wrap the app so every component can reach shared state.
ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <FleetProvider>
        <ToastProvider>
          <App />
        </ToastProvider>
      </FleetProvider>
    </BrowserRouter>
  </React.StrictMode>
);
