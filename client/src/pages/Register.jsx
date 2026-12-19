import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import SEO from '../components/common/SEO';
import GoogleSignInButton from '../components/common/GoogleSignInButton';
import { User, Building2, Mail, Lock, Phone, AlertCircle, ArrowRight, ExternalLink } from 'lucide-react';
import { trackSignUp } from '../utils/analytics';

export default function Register() {
  const [searchParams] = useSearchParams();
  const initialRole = searchParams.get('role') === 'employer' ? 'employer' : 'student';

  const [role, setRole] = useState(initialRole);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [frn, setFrn] = useState('');
  const [privacyAccepted, setPrivacyAccepted] = useState(false);
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const { register } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!privacyAccepted) {
      setError('You must read and agree to the CA Dwar Privacy Policy to register.');
      return;
    }

    if (!termsAccepted) {
      setError('You must accept the CA Dwar Terms of Use to register.');
      return;
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    setLoading(true);
    try {
      const res = await register({
        name,
        email,
        password,
        role,
        phone,
        companyName,
        frn,
        privacyAccepted: true,
        termsAccepted: true,
      });

      if (res.success) {
        trackSignUp({ method: 'email', role });
        if (role === 'employer') {
          navigate('/employer/company');
        } else {
          navigate('/student/profile');
        }
      } else {
        setError(res.message || 'Registration failed.');
      }
    } catch {
      setError('Something went wrong during registration.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[85vh] flex items-center justify-center px-4 py-12">
      <SEO title="Create an Account | CA Dwar" canonicalPath="/register" noindex={true} />
      <div className="max-w-lg w-full space-y-6">
        {/* Top Header */}
        <div className="text-center space-y-2">
          <Link to="/" className="inline-flex items-center gap-2">
            <div className="w-10 h-10 rounded-xl bg-[#102A43] flex items-center justify-center text-white font-bold text-xl">
              CD
            </div>
          </Link>
          <h1 className="text-2xl font-extrabold text-[#102A43]">
            Create Your CA Dwar Account
          </h1>
          <p className="text-sm text-slate-600">
            Join India's dedicated career network for the CA fraternity.
          </p>
        </div>

        {/* Form Container */}
        <div className="bg-white border border-[#D9E2EC] rounded-2xl p-6 sm:p-8 shadow-xs">
          {/* Role Switcher Tabs */}
          <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 rounded-xl mb-6">
            <button
              type="button"
              onClick={() => setRole('student')}
              className={`py-2 text-xs font-bold rounded-lg transition-all flex items-center justify-center gap-1.5 ${
                role === 'student'
                  ? 'bg-white text-[#102A43] shadow-xs'
                  : 'text-slate-600 hover:text-[#102A43]'
              }`}
            >
              <User className="w-4 h-4 text-[#176B87]" />
              <span>CA Student / Job Seeker</span>
            </button>

            <button
              type="button"
              onClick={() => setRole('employer')}
              className={`py-2 text-xs font-bold rounded-lg transition-all flex items-center justify-center gap-1.5 ${
                role === 'employer'
                  ? 'bg-white text-[#102A43] shadow-xs'
                  : 'text-slate-600 hover:text-[#102A43]'
              }`}
            >
              <Building2 className="w-4 h-4 text-purple-600" />
              <span>CA Firm / Corporate Employer</span>
            </button>
          </div>

          {role === 'student' && (
            <div className="space-y-4 mb-6">
              <GoogleSignInButton isSignUp={true} />
              <div className="relative flex items-center justify-center">
                <div className="border-t border-slate-200 w-full" />
                <span className="bg-white px-3 text-xs font-semibold uppercase tracking-wider text-slate-400 shrink-0">
                  or register with email
                </span>
                <div className="border-t border-slate-200 w-full" />
              </div>
            </div>
          )}

          {error && (
            <div className="mb-4 p-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                Full Legal Name
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={role === 'student' ? 'e.g. Aman Sharma' : 'e.g. CA Rajesh Mehta (Managing Partner)'}
                className="w-full px-3.5 py-2.5 text-sm text-[#102A43] rounded-xl border border-slate-200 focus:outline-hidden focus:border-[#176B87]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                Email Address
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={role === 'student' ? 'student@gmail.com' : 'partner@cafirm.com'}
                className="w-full px-3.5 py-2.5 text-sm text-[#102A43] rounded-xl border border-slate-200 focus:outline-hidden focus:border-[#176B87]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                Mobile Number (For WhatsApp / SMS updates)
              </label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91 98765 43210"
                className="w-full px-3.5 py-2.5 text-sm text-[#102A43] rounded-xl border border-slate-200 focus:outline-hidden focus:border-[#176B87]"
              />
            </div>

            {/* Extra fields if Employer */}
            {role === 'employer' && (
              <div className="space-y-4 pt-2 border-t border-slate-100">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                    CA Firm or Company Name
                  </label>
                  <input
                    type="text"
                    required
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    placeholder="e.g. M/s K.S. & Associates, Chartered Accountants"
                    className="w-full px-3.5 py-2.5 text-sm text-[#102A43] rounded-xl border border-slate-200 focus:outline-hidden focus:border-[#176B87]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                    ICAI Firm Registration Number (FRN) or Corporate CIN
                  </label>
                  <input
                    type="text"
                    required
                    value={frn}
                    onChange={(e) => setFrn(e.target.value)}
                    placeholder="e.g. 104523W / U74140MH2010PTC..."
                    className="w-full px-3.5 py-2.5 text-sm text-[#102A43] rounded-xl border border-slate-200 focus:outline-hidden focus:border-[#176B87]"
                  />
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                  Password
                </label>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Min 6 characters"
                  className="w-full px-3.5 py-2.5 text-sm text-[#102A43] rounded-xl border border-slate-200 focus:outline-hidden focus:border-[#176B87]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                  Confirm Password
                </label>
                <input
                  type="password"
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-type password"
                  className="w-full px-3.5 py-2.5 text-sm text-[#102A43] rounded-xl border border-slate-200 focus:outline-hidden focus:border-[#176B87]"
                />
              </div>
            </div>

            {/* Separate Mandatory Consent Checkboxes */}
            <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl space-y-2.5 text-xs text-slate-700 mt-2">
              <label className="flex items-start gap-2.5 cursor-pointer select-none">
                <input
                  type="checkbox"
                  required
                  checked={privacyAccepted}
                  onChange={(e) => setPrivacyAccepted(e.target.checked)}
                  className="mt-0.5 w-4 h-4 rounded border-slate-300 text-[#102A43] focus:ring-[#176B87] cursor-pointer"
                />
                <span className="leading-snug">
                  I have read and agree to the{' '}
                  <Link
                    to="/privacy-policy"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-bold text-[#176B87] underline inline-flex items-center gap-0.5"
                  >
                    <span>CA Dwar Privacy Policy</span>
                    <ExternalLink className="w-3 h-3" />
                  </Link>
                  .
                </span>
              </label>

              <label className="flex items-start gap-2.5 cursor-pointer select-none pt-2 border-t border-slate-200">
                <input
                  type="checkbox"
                  required
                  checked={termsAccepted}
                  onChange={(e) => setTermsAccepted(e.target.checked)}
                  className="mt-0.5 w-4 h-4 rounded border-slate-300 text-[#102A43] focus:ring-[#176B87] cursor-pointer"
                />
                <span className="leading-snug">
                  I accept the{' '}
                  <Link
                    to="/terms-of-use"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-bold text-[#176B87] underline inline-flex items-center gap-0.5"
                  >
                    <span>CA Dwar Terms of Use</span>
                    <ExternalLink className="w-3 h-3" />
                  </Link>
                  .
                </span>
              </label>
            </div>

            <button
              type="submit"
              disabled={loading || !privacyAccepted || !termsAccepted}
              className="w-full py-3 bg-[#102A43] hover:bg-[#176B87] disabled:bg-slate-300 disabled:cursor-not-allowed text-white font-bold text-sm rounded-xl shadow-xs transition-colors flex items-center justify-center gap-2 mt-4"
            >
              <span>{loading ? 'Creating Account...' : 'Complete Registration'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          <div className="pt-6 border-t border-slate-100 text-center text-xs text-slate-500 mt-6">
            Already have an account?{' '}
            <Link to="/login" className="font-bold text-[#176B87] hover:underline">
              Sign In
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
