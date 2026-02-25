import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import Layout from './components/Layout';

// Will create these next
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import TimeLogs from './pages/TimeLogs';
import Users from './pages/Users';
import TeamPulse from './pages/TeamPulse';

function App() {
  return (
    <AuthProvider>
      <Router>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/unauthorized" element={
            <div style={{ padding: '2rem', textAlign: 'center' }}>
              <h1>403 - Unauthorized</h1>
              <p>You don't have permission to view this page.</p>
            </div>
          } />

          <Route element={<ProtectedRoute><Layout /></ProtectedRoute>}>
            <Route path="/" element={<Dashboard />} />
            <Route path="/logs" element={<TimeLogs />} />
            <Route path="/team-pulse" element={<ProtectedRoute allowedRoles={['admin', 'hr']}><TeamPulse /></ProtectedRoute>} />
            <Route path="/users" element={<ProtectedRoute allowedRoles={['admin', 'hr']}><Users /></ProtectedRoute>} />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Router>
    </AuthProvider>
  );
}

export default App;
