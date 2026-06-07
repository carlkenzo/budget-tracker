import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import ProtectedRoute from './components/ProtectedRoute';
import Layout from './components/Layout';
import Dashboard from './pages/Dashboard';
import StudentsList from './pages/StudentsList';
import PaymentTracking from './pages/PaymentTracking';
import PaymentDetail from './pages/PaymentDetail';
import PaymentEvents from './pages/PaymentEvents';
import PaymentEventNew from './pages/PaymentEventNew';
import PaymentEventDetail from './pages/PaymentEventDetail';
import PaymentEventEdit from './pages/PaymentEventEdit';
import Login from './pages/Login';
import ErrorBoundary from './components/ErrorBoundary';

function App() {
  return (
    <ErrorBoundary>
      <Router>
        <AuthProvider>
          <ToastProvider>
            <Routes>
              <Route path="/login" element={<Login />} />
              <Route
                path="/"
                element={
                  <ProtectedRoute>
                    <Layout>
                      <Dashboard />
                    </Layout>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/students"
                element={
                  <ProtectedRoute>
                    <Layout>
                      <StudentsList />
                    </Layout>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/payments"
                element={
                  <ProtectedRoute>
                    <Layout>
                      <PaymentTracking />
                    </Layout>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/payments/:id"
                element={
                  <ProtectedRoute>
                    <Layout>
                      <PaymentDetail />
                    </Layout>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/payment-events"
                element={
                  <ProtectedRoute>
                    <Layout>
                      <PaymentEvents />
                    </Layout>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/payment-events/new"
                element={
                  <ProtectedRoute>
                    <Layout>
                      <PaymentEventNew />
                    </Layout>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/payment-events/:id"
                element={
                  <ProtectedRoute>
                    <Layout>
                      <PaymentEventDetail />
                    </Layout>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/payment-events/:id/edit"
                element={
                  <ProtectedRoute>
                    <Layout>
                      <PaymentEventEdit />
                    </Layout>
                  </ProtectedRoute>
                }
              />
            </Routes>
          </ToastProvider>
        </AuthProvider>
      </Router>
    </ErrorBoundary>
  );
}

export default App;
