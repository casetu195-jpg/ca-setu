import React, { createContext, useContext, useState, useEffect } from 'react';
import { authAPI } from '../services/api';

const AuthContext = createContext(null);

function cleanupLegacySharedCaches() {
  try {
    localStorage.removeItem('ca_setu_saved_jobs');
    localStorage.removeItem('ca_setu_applications');
    localStorage.removeItem('ca_setu_users_db');
  } catch {}
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('ca_setu_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const [loading, setLoading] = useState(true);

  // Verify session on mount with backend if token exists
  useEffect(() => {
    cleanupLegacySharedCaches();

    const token = localStorage.getItem('ca_setu_token');
    if (token) {
      authAPI
        .getMe()
        .then((res) => {
          if (res.data?.success && res.data?.user) {
            setUser(res.data.user);
            localStorage.setItem('ca_setu_user', JSON.stringify(res.data.user));
          }
        })
        .catch((err) => {
          const status = err?.response?.status;
          if (status === 401 || status === 403 || status === 404) {
            localStorage.removeItem('ca_setu_token');
            localStorage.removeItem('ca_setu_user');
            setUser(null);
          }
        })
        .finally(() => setLoading(false));
    } else {
      setLoading(false);
    }
  }, []);

  // Listen for session expiration emitted by Axios interceptor
  useEffect(() => {
    const handleSessionExpired = () => {
      setUser(null);
    };
    window.addEventListener('cadwar:session-expired', handleSessionExpired);
    return () => window.removeEventListener('cadwar:session-expired', handleSessionExpired);
  }, []);

  const login = async (email, password) => {
    const normalizedEmail = email.trim().toLowerCase();

    try {
      const res = await authAPI.login(normalizedEmail, password);
      if (res.data?.success && res.data?.token) {
        cleanupLegacySharedCaches();
        const { token, user: userData } = res.data;
        localStorage.setItem('ca_setu_token', token);
        localStorage.setItem('ca_setu_user', JSON.stringify(userData));
        setUser(userData);
        return { success: true, user: userData };
      }
      return {
        success: false,
        message: res.data?.message || 'Unable to sign in. Please try again.',
      };
    } catch (apiError) {
      return {
        success: false,
        message:
          apiError.response?.data?.message ||
          apiError.message ||
          'Unable to connect to authentication server.',
      };
    }
  };

  const register = async ({
    name,
    email,
    password,
    role,
    phone,
    companyName,
    frn,
    privacyAccepted,
    termsAccepted,
  }) => {
    const normalizedEmail = email.trim().toLowerCase();

    if (role === 'admin') {
      return { success: false, message: 'Admin accounts cannot be registered publicly.' };
    }

    if (!privacyAccepted) {
      return { success: false, message: 'You must read and agree to the CA Dwar Privacy Policy to register.' };
    }
    if (!termsAccepted) {
      return { success: false, message: 'You must accept the CA Dwar Terms of Use to register.' };
    }

    try {
      const res = await authAPI.register({
        name,
        email: normalizedEmail,
        password,
        role: role || 'student',
        phone: phone ? phone.trim() : '',
        companyName,
        frn,
        privacyAccepted: true,
        termsAccepted: true,
      });

      if (res.data?.success && res.data?.token) {
        cleanupLegacySharedCaches();
        const { token, user: userData } = res.data;
        localStorage.setItem('ca_setu_token', token);
        localStorage.setItem('ca_setu_user', JSON.stringify(userData));
        setUser(userData);
        return { success: true, user: userData };
      }
      return {
        success: false,
        message: res.data?.message || 'Registration could not be completed.',
      };
    } catch (apiError) {
      return {
        success: false,
        message:
          apiError.response?.data?.message ||
          apiError.message ||
          'Unable to complete registration. Please check your connection and try again.',
      };
    }
  };

  const loginWithGoogle = async (credential) => {
    try {
      const res = await authAPI.googleAuth(credential);
      if (res.data?.success && res.data?.token) {
        cleanupLegacySharedCaches();
        const { token, user: userData, isNewUser } = res.data;
        localStorage.setItem('ca_setu_token', token);
        localStorage.setItem('ca_setu_user', JSON.stringify(userData));
        setUser(userData);
        return { success: true, user: userData, isNewUser };
      }
      return { success: false, message: 'Google sign-in could not be completed.' };
    } catch (err) {
      return {
        success: false,
        message: err.response?.data?.message || err.message || 'Failed to authenticate with Google.',
      };
    }
  };

  const submitConsent = async ({ privacyAccepted, termsAccepted }) => {
    try {
      const res = await authAPI.recordConsent({
        privacyAccepted: !!privacyAccepted,
        termsAccepted: !!termsAccepted,
        privacyVersion: '1.0',
        termsVersion: '1.0',
      });
      if (res.data?.success) {
        const updatedUser = {
          ...user,
          privacyConsent: res.data.privacyConsent,
          termsConsent: res.data.termsConsent,
        };
        setUser(updatedUser);
        localStorage.setItem('ca_setu_user', JSON.stringify(updatedUser));
        return { success: true, user: updatedUser };
      }
      return { success: false, message: res.data?.message || 'Failed to save consent.' };
    } catch (err) {
      return {
        success: false,
        message: err.response?.data?.message || 'Failed to save consent. Please try again.',
      };
    }
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem('ca_setu_token');
    localStorage.removeItem('ca_setu_user');
    cleanupLegacySharedCaches();
  };

  const updateStudentProfile = async (profileData) => {
    if (!user) return { success: false, message: 'Authentication required.' };
    try {
      const res = await authAPI.updateProfile(profileData);
      if (res.data?.success && res.data?.user) {
        setUser(res.data.user);
        localStorage.setItem('ca_setu_user', JSON.stringify(res.data.user));
        return { success: true, user: res.data.user };
      }
      return { success: false, message: res.data?.message || 'Failed to update profile.' };
    } catch (err) {
      return {
        success: false,
        message: err.response?.data?.message || err.message || 'Unable to save profile changes.',
      };
    }
  };

  const hasAcceptedPrivacy = user?.privacyConsent?.accepted === true;
  const hasAcceptedTerms = user?.termsConsent?.accepted === true;
  const needsConsent = !!user && (!hasAcceptedPrivacy || !hasAcceptedTerms);

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAuthenticated: !!user,
        isStudent: user?.role === 'student',
        isEmployer: user?.role === 'employer',
        isAdmin: user?.role === 'admin',
        needsConsent,
        hasAcceptedPrivacy,
        hasAcceptedTerms,
        login,
        loginWithGoogle,
        submitConsent,
        register,
        logout,
        updateStudentProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
