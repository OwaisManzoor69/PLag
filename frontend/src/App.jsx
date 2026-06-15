import React, { useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Dashboard from './pages/Dashboard';
import ResultDetail from './pages/ResultDetail';
import Login from './pages/Login';
import Register from './pages/Register';

function App() {
  useEffect(() => {
    const initAuth = async () => {
      const token = localStorage.getItem('access_token');
      const user = localStorage.getItem('user');
      const isAuthPage = window.location.pathname === '/login' || window.location.pathname === '/register';

      if (isAuthPage) return;

      // Already done this reload cycle — don't loop
      const alreadyInit = sessionStorage.getItem('auto_login_done');
      if (alreadyInit) return;

      // If token is missing, or is the stale invalid 'mock_token', do a silent login
      if (!token || token === 'mock_token' || !user) {
        try {
          const response = await fetch('http://127.0.0.1:8000/api/auth/login/', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              email: 'admin@detector.com',
              password: 'admin123'
            })
          });

          if (response.ok) {
            const data = await response.json();
            localStorage.setItem('access_token', data.access);
            localStorage.setItem('refresh_token', data.refresh);
            localStorage.setItem('user', JSON.stringify(data.user));
            localStorage.setItem('view_mode', 'admin');
            // Set guard before reload so we don't loop
            sessionStorage.setItem('auto_login_done', '1');
            window.location.reload();
          }
        } catch (err) {
          console.error('Auto-login failed. Backend may be offline:', err);
        }
      } else {
        // Token already present — mark as done
        sessionStorage.setItem('auto_login_done', '1');
      }
    };

    initAuth();
  }, []);

  return (
    <Router>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        
        <Route path="/" element={<Dashboard />} />
        <Route path="/dashboard" element={<Navigate to="/" replace />} />
        <Route path="/result/:id" element={<ResultDetail />} />
        
        {/* Fallback route redirecting to home/dashboard */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Router>
  );
}

export default App;

