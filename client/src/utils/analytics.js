// Google Analytics 4 (GA4) Official Implementation with Consent Mode v2 & Strict Zero-PII Safeguards

export const ANALYTICS_CONSENT_KEY = 'cadwar_analytics_consent';
export const ANALYTICS_CONSENT_OPEN_EVENT = 'cadwar:open-analytics-consent';

const PII_KEY_REGEX = /^(email|name|fullname|phone|mobile|password|token|secret|address|userid|studentemail|recruiteremail|frn|cin|icairegistrationnumber|googleid|avatar)$/i;
const EMAIL_VALUE_REGEX = /\b[^\s@]+@[^\s@]+\.[^\s@]+\b/g;
const PHONE_VALUE_REGEX = /(?:\+91[\s-]?)?[6-9]\d{9}\b/g;

let hasInitializedStub = false;
let configuredId = null;
let hasGrantedConsentApplied = false;
let sessionDismissed = false;
let lastPagePathTracked = '';
let lastPageTrackedAt = 0;
let lastJobViewId = '';
let lastJobViewAt = 0;

export function getMeasurementId(overrideId) {
  let raw = overrideId;
  if (raw === undefined) {
    try {
      raw = import.meta.env?.VITE_GA_MEASUREMENT_ID;
    } catch {
      raw = '';
    }
  }
  const trimmed = String(raw || '').trim();
  if (!trimmed || /^G-X+$/i.test(trimmed)) return '';
  if (!/^G-[A-Z0-9]{6,16}$/i.test(trimmed)) return '';
  return trimmed.toUpperCase();
}

export function isGaConfigured(overrideId) {
  return Boolean(getMeasurementId(overrideId));
}

export function getAnalyticsConsent() {
  if (typeof window === 'undefined') return null;
  try {
    const val = window.localStorage.getItem(ANALYTICS_CONSENT_KEY);
    if (val === 'granted' || val === 'denied') return val;
    if (sessionDismissed) return 'denied';
    try {
      if (window.sessionStorage?.getItem(ANALYTICS_CONSENT_KEY) === 'denied') return 'denied';
    } catch {}
    return null;
  } catch {
    return sessionDismissed ? 'denied' : null;
  }
}

export function sanitizeString(str, maxLen = 100) {
  return String(str || '')
    .replace(EMAIL_VALUE_REGEX, '[redacted]')
    .replace(PHONE_VALUE_REGEX, '[redacted]')
    .trim()
    .slice(0, maxLen);
}

export function sanitizeEventParams(params = {}) {
  const safe = {};
  for (const [key, value] of Object.entries(params || {})) {
    if (value === undefined || value === null || value === '') continue;
    if (PII_KEY_REGEX.test(key)) continue;

    if (typeof value === 'string') {
      safe[key] = sanitizeString(value, 100);
    } else if (typeof value === 'number' || typeof value === 'boolean') {
      safe[key] = value;
    }
  }
  return safe;
}

export function sanitizeUrlPath(rawPath = '/') {
  const safeStr = String(rawPath || '/');
  try {
    const u = new URL(safeStr, 'https://cadwar.in');
    // Remove potentially sensitive query params while retaining filter/search context
    ['token', 'email', 'code', 'state', 'credential'].forEach((k) => u.searchParams.delete(k));
    const search = u.searchParams.toString();
    return sanitizeString(search ? `${u.pathname}?${search}` : u.pathname, 200) || '/';
  } catch {
    return '/';
  }
}

function expireAnalyticsCookies() {
  if (typeof document === 'undefined' || typeof window === 'undefined') return;
  try {
    const hostParts = window.location.hostname.split('.');
    const domains = [''];
    if (hostParts.length >= 2) {
      domains.push(window.location.hostname);
      domains.push('.' + hostParts.slice(-2).join('.'));
    }

    const cookieNames = document.cookie
      .split(';')
      .map((c) => c.trim().split('=')[0])
      .filter((name) => name === '_ga' || name.startsWith('_ga_') || name === '_gid');

    cookieNames.forEach((name) => {
      domains.forEach((domain) => {
        const domainAttr = domain ? `; domain=${domain}` : '';
        document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/${domainAttr}`;
      });
    });
  } catch {}
}

export function ensureGtagStub() {
  if (typeof window === 'undefined') return;
  window.dataLayer = window.dataLayer || [];
  if (typeof window.gtag !== 'function') {
    window.gtag = function gtag() {
      window.dataLayer.push(arguments);
    };
  }
  if (!hasInitializedStub) {
    hasInitializedStub = true;
    window.gtag('consent', 'default', {
      ad_storage: 'denied',
      ad_user_data: 'denied',
      ad_personalization: 'denied',
      analytics_storage: 'denied',
      wait_for_update: 500,
    });
  }
}

export function initGA4(overrideId) {
  if (typeof window === 'undefined' || typeof document === 'undefined') return false;
  const id = getMeasurementId(overrideId);
  if (!id) return false;
  if (getAnalyticsConsent() !== 'granted') return false;

  window[`ga-disable-${id}`] = false;
  ensureGtagStub();

  if (!hasGrantedConsentApplied) {
    hasGrantedConsentApplied = true;
    window.gtag('consent', 'update', {
      analytics_storage: 'granted',
      ad_storage: 'denied',
      ad_user_data: 'denied',
      ad_personalization: 'denied',
    });
  }

  if (!document.getElementById('ca-dwar-ga4-script')) {
    const script = document.createElement('script');
    script.id = 'ca-dwar-ga4-script';
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(id)}`;
    document.head.appendChild(script);
  }

  if (configuredId !== id) {
    configuredId = id;
    window.gtag('js', new Date());
    window.gtag('config', id, {
      send_page_view: false, // Explicit SPA page_view tracking avoids duplicate initial hits
      anonymize_ip: true,
      allow_google_signals: false,
      allow_ad_personalization_signals: false,
    });
  }

  return true;
}

export function grantAnalyticsConsent(overrideId) {
  if (typeof window === 'undefined') return false;
  sessionDismissed = false;
  try {
    window.localStorage.setItem(ANALYTICS_CONSENT_KEY, 'granted');
  } catch {}
  try {
    window.sessionStorage?.setItem(ANALYTICS_CONSENT_KEY, 'granted');
  } catch {}
  return initGA4(overrideId);
}

export function revokeAnalyticsConsent(overrideId) {
  if (typeof window === 'undefined') return;
  sessionDismissed = true;
  hasGrantedConsentApplied = false;
  try {
    window.localStorage.setItem(ANALYTICS_CONSENT_KEY, 'denied');
  } catch {}
  try {
    window.sessionStorage?.setItem(ANALYTICS_CONSENT_KEY, 'denied');
  } catch {}

  const id = getMeasurementId(overrideId);
  if (id) {
    window[`ga-disable-${id}`] = true;
  }
  if (typeof window.gtag === 'function') {
    window.gtag('consent', 'update', {
      analytics_storage: 'denied',
      ad_storage: 'denied',
      ad_user_data: 'denied',
      ad_personalization: 'denied',
    });
  }
  expireAnalyticsCookies();
}

export function trackEvent(eventName, params = {}, overrideId) {
  if (typeof window === 'undefined') return false;
  const id = getMeasurementId(overrideId);
  if (!id || getAnalyticsConsent() !== 'granted') return false;
  if (!initGA4(id)) return false;

  const cleanName = sanitizeString(eventName, 40);
  if (!cleanName) return false;

  const cleanParams = sanitizeEventParams(params);
  window.gtag('event', cleanName, cleanParams);
  return true;
}

export function trackPageView(pagePath, pageTitle, overrideId) {
  if (typeof window === 'undefined') return false;
  const id = getMeasurementId(overrideId);
  if (!id || getAnalyticsConsent() !== 'granted') return false;

  const cleanPath = sanitizeUrlPath(pagePath || window.location.pathname + window.location.search);
  const now = Date.now();
  // Deduplicate StrictMode double-renders or immediate identical location updates
  if (cleanPath === lastPagePathTracked && now - lastPageTrackedAt < 1500) {
    return false;
  }

  if (!initGA4(id)) return false;

  lastPagePathTracked = cleanPath;
  lastPageTrackedAt = now;

  const origin = window.location.origin || 'https://cadwar.in';
  window.gtag('event', 'page_view', {
    page_path: cleanPath,
    page_location: `${origin}${cleanPath}`,
    page_title: sanitizeString(pageTitle || document.title || 'CA Dwar', 100),
  });
  return true;
}

export function trackJobView(job, overrideId) {
  if (!job) return false;
  const jobId = String(job.id || job._id || '').trim();
  if (!jobId) return false;

  const now = Date.now();
  if (jobId === lastJobViewId && now - lastJobViewAt < 3000) {
    return false;
  }

  const sent = trackEvent(
    'view_job_listing',
    {
      job_id: jobId,
      job_title: job.title,
      company_name: job.companyName,
      job_category: job.category,
      job_city: job.city,
      application_method: job.applicationMethod || 'external',
    },
    overrideId
  );

  if (sent) {
    lastJobViewId = jobId;
    lastJobViewAt = now;
  }
  return sent;
}

export function trackApplyNowClick({ job, method, destinationType }, overrideId) {
  if (!job) return false;
  return trackEvent(
    'apply_now_click',
    {
      job_id: String(job.id || job._id || '').trim(),
      job_title: job.title,
      company_name: job.companyName,
      job_category: job.category,
      job_city: job.city,
      application_method: method || job.applicationMethod || 'external',
      destination_type: destinationType || 'external_portal',
    },
    overrideId
  );
}

export function trackApplicationSubmit(job, overrideId) {
  if (!job) return false;
  return trackEvent(
    'application_submitted',
    {
      job_id: String(job.id || job._id || '').trim(),
      job_title: job.title,
      company_name: job.companyName,
      job_category: job.category,
      job_city: job.city,
      application_method: 'internal',
    },
    overrideId
  );
}

export function trackSignUp({ method = 'email', role = 'student' } = {}, overrideId) {
  return trackEvent(
    'sign_up',
    {
      method,
      user_role: role,
    },
    overrideId
  );
}

export function openAnalyticsConsentBanner() {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(ANALYTICS_CONSENT_OPEN_EVENT));
}

export function __resetAnalyticsStateForTesting() {
  hasInitializedStub = false;
  configuredId = null;
  hasGrantedConsentApplied = false;
  sessionDismissed = false;
  lastPagePathTracked = '';
  lastPageTrackedAt = 0;
  lastJobViewId = '';
  lastJobViewAt = 0;
}
