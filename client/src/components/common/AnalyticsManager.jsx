import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  ANALYTICS_CONSENT_OPEN_EVENT,
  getAnalyticsConsent,
  grantAnalyticsConsent,
  initGA4,
  isGaConfigured,
  revokeAnalyticsConsent,
  trackPageView,
} from '../../utils/analytics';

/**
 * Handles Google Analytics 4 initialization, SPA route page_view tracking
 * (without duplicate initial hits), and Google Consent Mode v2 user choice.
 */
export default function AnalyticsManager() {
  const location = useLocation();
  const gaConfigured = isGaConfigured();

  const [consent, setConsent] = useState(() => getAnalyticsConsent());
  const [bannerOpen, setBannerOpen] = useState(
    () => gaConfigured && getAnalyticsConsent() === null
  );

  // Initialize gtag / Consent Mode once on mount
  useEffect(() => {
    if (!gaConfigured) return;
    initGA4();
  }, [gaConfigured]);

  // Listen for manual "Analytics Preferences" re-open requests from Footer / Privacy Policy
  useEffect(() => {
    const handleOpen = () => {
      setConsent(getAnalyticsConsent());
      setBannerOpen(true);
    };

    window.addEventListener(ANALYTICS_CONSENT_OPEN_EVENT, handleOpen);
    return () => {
      window.removeEventListener(ANALYTICS_CONSENT_OPEN_EVENT, handleOpen);
    };
  }, []);

  // Track SPA route changes on pathname/search transitions (short tick allows <SEO> to update document.title)
  useEffect(() => {
    if (!gaConfigured || consent !== 'granted') return;

    const timer = window.setTimeout(() => {
      trackPageView(
        `${location.pathname}${location.search || ''}`,
        document.title
      );
    }, 60);

    return () => window.clearTimeout(timer);
  }, [gaConfigured, consent, location.pathname, location.search]);

  const handleAccept = () => {
    grantAnalyticsConsent();
    setConsent('granted');
    setBannerOpen(false);
    trackPageView(
      `${location.pathname}${location.search || ''}`,
      document.title
    );
  };

  const handleDecline = () => {
    revokeAnalyticsConsent();
    setConsent('denied');
    setBannerOpen(false);
  };

  if (!bannerOpen) return null;

  return (
    <aside
      role="dialog"
      aria-label="Analytics and cookie preferences"
      className="fixed bottom-20 lg:bottom-5 right-4 left-4 sm:left-auto sm:max-w-md z-50 rounded-xl border border-slate-200 bg-white/95 backdrop-blur shadow-xl p-4 text-[#152B45]"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="text-sm font-bold text-[#173B63]">
            Analytics Preferences
          </h3>
          <p className="mt-1 text-xs leading-relaxed text-slate-600">
            CA Dwar uses privacy-conscious Google Analytics 4 to measure
            aggregate visitor traffic and improve job discovery. We never send
            your name, email, or phone number to analytics.{' '}
            <Link
              to="/privacy-policy"
              className="text-[#176FA8] underline hover:text-[#152B45]"
            >
              Privacy Policy
            </Link>
            .
          </p>
        </div>
        <button
          type="button"
          onClick={() => setBannerOpen(false)}
          aria-label="Close analytics preferences"
          className="text-slate-400 hover:text-slate-600 text-xs font-semibold px-1.5 py-0.5 rounded"
        >
          ✕
        </button>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-end gap-2">
        <button
          type="button"
          onClick={handleDecline}
          className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
            consent === 'denied'
              ? 'border-slate-400 bg-slate-100 text-slate-800'
              : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
          }`}
        >
          Decline
        </button>
        <button
          type="button"
          onClick={handleAccept}
          className="px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-[#173B63] text-white hover:bg-[#176FA8] transition-colors"
        >
          Accept Analytics
        </button>
      </div>
    </aside>
  );
}
