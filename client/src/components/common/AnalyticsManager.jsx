import { useEffect, useState, useCallback } from 'react';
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

  // Initialize gtag / Consent Mode once on mount if consent is already granted
  useEffect(() => {
    if (!gaConfigured || consent !== 'granted') return;
    initGA4();
  }, [gaConfigured, consent]);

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

  const handleAccept = useCallback(() => {
    grantAnalyticsConsent();
    setConsent('granted');
    setBannerOpen(false);
  }, []);

  const handleDecline = useCallback(() => {
    revokeAnalyticsConsent();
    setConsent('denied');
    setBannerOpen(false);
  }, []);

  // Allow Escape key to cleanly dismiss banner (persisting non-consent)
  useEffect(() => {
    if (!bannerOpen) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        handleDecline();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [bannerOpen, handleDecline]);

  if (!bannerOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="false"
      aria-label="Analytics and cookie preferences"
      className="fixed bottom-20 lg:bottom-5 right-4 left-4 sm:left-auto sm:max-w-md z-50 rounded-xl border border-[#D9E2EC] bg-white/95 backdrop-blur shadow-md p-4 text-[#102A43]"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="text-sm font-bold text-[#102A43]">
            Analytics Preferences
          </h3>
          <p className="mt-1 text-xs leading-relaxed text-[#52616B]">
            CA Dwar uses privacy-conscious Google Analytics 4 to measure
            aggregate visitor traffic and improve job discovery. We never send
            your name, email, or phone number to analytics.{' '}
            <Link
              to="/privacy-policy"
              className="text-[#176B87] underline hover:text-[#102A43]"
            >
              Privacy Policy
            </Link>
            .
          </p>
        </div>
        <button
          type="button"
          onClick={handleDecline}
          aria-label="Close analytics preferences"
          className="text-[#52616B] hover:text-[#102A43] text-xs font-semibold px-1.5 py-0.5 rounded cursor-pointer"
        >
          ✕
        </button>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-end gap-2">
        <button
          type="button"
          onClick={handleDecline}
          className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
            consent === 'denied'
              ? 'border-[#52616B] bg-[#EEF4F8] text-[#102A43]'
              : 'border-[#D9E2EC] bg-white text-[#52616B] hover:bg-[#F7F8FA]'
          }`}
        >
          Decline
        </button>
        <button
          type="button"
          onClick={handleAccept}
          className="px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-[#102A43] text-white hover:bg-[#176B87] transition-colors cursor-pointer"
        >
          Accept Analytics
        </button>
      </div>
    </div>
  );
}
