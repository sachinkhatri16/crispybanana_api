import { useAuth } from '../hooks/useAuth.js';

/**
 * Client-side route protection wrapper enforcing authentication before rendering `children`.
 */
export default function ProtectedRoute({ children, fallback = null, onRedirect }) {
  const { isAuthenticated, loading } = useAuth();

  // Loading gate: wait for AuthContext's `/auth/me` session verification to finish
  // before deciding whether to grant access or redirect
  if (loading) {
    return (
      <div style={{ display: 'grid', placeItems: 'center', height: '300px' }}>
        <span className="spinner" />
      </div>
    );
  }

  // Access denied: notify optional redirect callback and render fallback view
  if (!isAuthenticated) {
    if (onRedirect) onRedirect();
    return fallback;
  }

  // Authenticated: render protected route content
  return children;
}

