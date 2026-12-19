import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { MotionConfig } from 'framer-motion';
import { FilterProvider } from './data/FilterContext.jsx';
import App from './App.jsx';
import './styles/globals.css';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <MotionConfig reducedMotion="user">
      <FilterProvider>
        <App />
      </FilterProvider>
    </MotionConfig>
  </StrictMode>
);
