import { useContext } from 'react';
import { AuthContext } from '../context/AuthContext.jsx';

/**
 * Custom hook giving components and route guards access to AuthContext state
 * (`user`, `token`, `isAuthenticated`, `loading`) and session actions.
 * Throws early if invoked outside `<AuthProvider>` to prevent silent undefined access.
 */
export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export default useAuth;

