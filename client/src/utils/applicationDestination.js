/**
 * Client-side employer application destination validator & Cases A-E resolver.
 * Mirrors server/utils/applicationDestination.js with zero Node dependencies so
 * isolated Vite/Vercel builds in client/ work standalone.
 */

/**
 * Effective cutoff for the new application-resolution & verification rules:
 *  - Historical (< 28 Dec 2026 00:00:00 IST): preserve exact pre-Dec 21 behavior
 *  - New (>= 28 Dec 2026 00:00:00 IST): use Cases A-E resolver & verification rules
 */
export const NEW_APPLICATION_SYSTEM_CUTOFF_ISO = '2026-12-27T18:30:00.000Z';
export const NEW_APPLICATION_SYSTEM_CUTOFF_MS = Date.parse(NEW_APPLICATION_SYSTEM_CUTOFF_ISO);

/**
 * Returns true only for vacancies created/first ingested from 28 Dec 2026 00:00 IST onwards.
 * Uses the immutable first-ingestion timestamp (`createdAt`) and safely defaults
 * missing or invalid timestamps to `false` (preserving legacy behavior).
 */
export function isNewApplicationSystemJob(job) {
  if (!job || typeof job !== 'object') return false;
  const rawCreatedAt = job.createdAt;
  if (rawCreatedAt === undefined || rawCreatedAt === null || rawCreatedAt === '') return false;
  const normalized =
    typeof rawCreatedAt === 'object' && !(rawCreatedAt instanceof Date) && rawCreatedAt.$date
      ? rawCreatedAt.$date
      : rawCreatedAt;
  const ts = normalized instanceof Date ? normalized.getTime() : Date.parse(String(normalized));
  return Number.isFinite(ts) && ts >= NEW_APPLICATION_SYSTEM_CUTOFF_MS;
}

export const THIRD_PARTY_SOURCE_DOMAINS = [
  'linkedin.com',
  'lnkd.in',
  'cabuddy.in',
  'cabuddy.com',
  'news.google.com',
  'caway.in',
  'naukri.com',
  'indeed.com',
  'indeed.co.in',
  'foundit.in',
  'monsterindia.com',
  'shine.com',
  'internshala.com',
  'freshersworld.com',
  'timesjobs.com',
  'instahyre.com',
  'hirist.com',
  'hirist.tech',
  'iimjobs.com',
  'glassdoor.com',
  'glassdoor.co.in',
  'simplyhired.com',
  'simplyhired.co.in',
  'jooble.org',
  'caclubindia.com',
  'casansaar.com',
  'taxguru.in',
  'castudyclub.com',
  'cadwar.in',
  'unstop.com',
  'cutshort.io',
  'apna.co',
  'wellfound.com',
  't.me',
  'telegram.me',
  'whatsapp.com',
  'wa.me',
];

export const BLOCKED_SHORTENER_DOMAINS = [
  'bit.ly',
  'inkd.in',
  'tinyurl.com',
  't.co',
  'cutt.ly',
  'rb.gy',
  'shorturl.at',
  'is.gd',
  'ow.ly',
  'rebrand.ly',
  'buff.ly',
  'goo.gl',
];

export const SUPPORTED_FORM_DOMAINS = [
  'forms.gle',
  'docs.google.com/forms',
  'forms.office.com',
  'forms.cloud.microsoft',
  'typeform.com',
  'forms.zoho.com',
  'forms.zoho.in',
  'tally.so',
  'jotform.com',
  'surveymonkey.com',
  'airtable.com',
];

export const SUPPORTED_ATS_DOMAINS = [
  'myworkdayjobs.com',
  'workday.com',
  'greenhouse.io',
  'lever.co',
  'smartrecruiters.com',
  'darwinbox.in',
  'darwinbox.com',
  'keka.com',
  'kekahire.com',
  'talentlyft.com',
  'recruitee.com',
  'bamboohr.com',
  'breezy.hr',
  'rippling.com',
  'freshteam.com',
  'jobvite.com',
  'taleo.net',
  'successfactors.com',
  'successfactors.eu',
  'oraclecloud.com',
  'icims.com',
  'ashbyhq.com',
  'workable.com',
  'phenompeople.com',
  'eightfold.ai',
  'zohorecruit.com',
  'zohorecruit.in',
];

export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const EMAIL_IN_TEXT_REGEX = /\b([A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,})\b/g;
const URL_IN_TEXT_REGEX = /https?:\/\/[^\s<>'"()[\]{},;]+/gi;

const PLACEHOLDER_EMAILS = new Set([
  'example@example.com',
  'email@example.com',
  'test@test.com',
  'user@domain.com',
  'yourname@company.com',
]);

export function isHostMatchingDomain(hostname, domain) {
  const host = String(hostname || '').toLowerCase().replace(/\.$/, '');
  const dom = String(domain || '').toLowerCase().replace(/\.$/, '');
  return host === dom || host.endsWith('.' + dom);
}

const LINKEDIN_JOB_VIEW_PATH_RE = /^\/(?:comm\/)?jobs\/view\/([a-z0-9][a-z0-9._~%-]{1,})\/?$/i;
const LINKEDIN_NON_JOB_SLUGS = new Set([
  'search',
  'collections',
  'recommended',
  'saved',
  'closed',
  'closedform',
  'login',
  'authwall',
]);

export function isValidLinkedInJobUrl(hostname, pathname) {
  if (!isHostMatchingDomain(hostname, 'linkedin.com')) return false;
  const rawPath = String(pathname || '').trim();
  let decoded = rawPath.toLowerCase();
  try {
    decoded = decodeURIComponent(rawPath).toLowerCase();
  } catch {
    return false;
  }
  if (rawPath.includes('..') || decoded.includes('..') || rawPath.includes('\\')) return false;
  const m = rawPath.match(LINKEDIN_JOB_VIEW_PATH_RE);
  if (!m) return false;
  let slug = m[1].toLowerCase();
  try {
    slug = decodeURIComponent(m[1]).toLowerCase();
  } catch {
    slug = m[1].toLowerCase();
  }
  return !LINKEDIN_NON_JOB_SLUGS.has(slug);
}

export function sanitizeEmail(raw) {
  if (!raw || typeof raw !== 'string') return '';
  const trimmed = raw.trim().replace(/[.,;:]+$/, '');
  if (!EMAIL_REGEX.test(trimmed)) return '';
  const lower = trimmed.toLowerCase();
  if (PLACEHOLDER_EMAILS.has(lower)) return '';
  if (/\.(png|jpg|jpeg|gif|svg|webp)$/i.test(lower)) return '';
  return trimmed;
}

export function extractHostnameAndPath(rawUrl) {
  try {
    let normalized = String(rawUrl || '').trim();
    if (!normalized || /^(javascript|data|vbscript):/i.test(normalized)) return null;
    if (!/^https?:\/\//i.test(normalized)) {
      if (normalized.includes('://')) return null;
      normalized = 'https://' + normalized;
    }
    const urlObj = new URL(normalized);
    if (urlObj.protocol !== 'http:' && urlObj.protocol !== 'https:') return null;
    const hostname = urlObj.hostname.toLowerCase().replace(/^www\./, '');
    if (!hostname || !hostname.includes('.')) return null;
    const tld = hostname.split('.').pop() || '';
    if (tld.length < 2 || !/^[a-z]+$/i.test(tld)) return null;
    if (hostname.startsWith('lnkd.') && hostname !== 'lnkd.in') return null;

    return {
      hostname,
      pathname: urlObj.pathname.toLowerCase(),
      fullUrl: urlObj.href,
    };
  } catch {
    return null;
  }
}

export function evaluateApplicationDestination(rawUrl, _companyName = '') {
  const details = extractHostnameAndPath(rawUrl);
  if (!details) {
    return {
      status: 'INVALID_URL',
      isAllowed: false,
      isSupported: false,
      hostname: '',
      fullUrl: '',
      reason: 'Invalid URL',
    };
  }

  const { hostname, pathname, fullUrl } = details;
  const fullLower = `${hostname}${pathname}`;

  if (/(?:^|[.-])linkedin(?:[.-]|$)/i.test(hostname) && !isHostMatchingDomain(hostname, 'linkedin.com')) {
    return {
      status: 'INVALID_URL',
      isAllowed: false,
      isSupported: false,
      hostname,
      fullUrl,
      reason: 'Lookalike LinkedIn domain blocked',
    };
  }

  if (pathname.includes('/closedform') || pathname.endsWith('/closed')) {
    return {
      status: 'CLOSED_FORM',
      isAllowed: false,
      isSupported: false,
      hostname,
      fullUrl,
      reason: 'Closed application form',
    };
  }

  if (isValidLinkedInJobUrl(hostname, pathname)) {
    return {
      status: 'SUPPORTED_ATS',
      destinationType: 'ats_portal',
      isAllowed: true,
      isSupported: true,
      hostname,
      fullUrl,
      reason: 'Verified LinkedIn Job Posting',
    };
  }

  if (
    hostname.includes('cabuddy') ||
    hostname.includes('ca-buddy') ||
    isHostMatchingDomain(hostname, 'linkedin.com') ||
    isHostMatchingDomain(hostname, 'lnkd.in') ||
    isHostMatchingDomain(hostname, 'news.google.com')
  ) {
    return {
      status: 'BLOCKED_THIRD_PARTY_SOURCE',
      isAllowed: false,
      isSupported: false,
      hostname,
      fullUrl,
      reason: 'Third-party post reference only (LinkedIn / CA Buddy / Google News)',
    };
  }

  const blockedAgg = THIRD_PARTY_SOURCE_DOMAINS.find((d) => isHostMatchingDomain(hostname, d));
  if (blockedAgg) {
    return {
      status: 'BLOCKED_AGGREGATOR',
      isAllowed: false,
      isSupported: false,
      hostname,
      fullUrl,
      reason: `Blocked third-party portal (${blockedAgg})`,
    };
  }

  const blockedShort = BLOCKED_SHORTENER_DOMAINS.find((d) => isHostMatchingDomain(hostname, d));
  if (blockedShort) {
    return {
      status: 'BLOCKED_SHORTENER',
      isAllowed: false,
      isSupported: false,
      hostname,
      fullUrl,
      reason: `Blocked shortener (${blockedShort})`,
    };
  }

  if (SUPPORTED_FORM_DOMAINS.some((d) => fullLower.includes(d) || isHostMatchingDomain(hostname, d))) {
    return {
      status: 'SUPPORTED_FORM',
      destinationType: 'google_form',
      isAllowed: true,
      isSupported: true,
      hostname,
      fullUrl,
      reason: 'Direct Application Form',
    };
  }

  if (SUPPORTED_ATS_DOMAINS.some((d) => isHostMatchingDomain(hostname, d))) {
    return {
      status: 'SUPPORTED_ATS',
      destinationType: 'ats_portal',
      isAllowed: true,
      isSupported: true,
      hostname,
      fullUrl,
      reason: 'Verified Employer ATS Portal',
    };
  }

  return {
    status: 'OFFICIAL_WEBSITE',
    destinationType: 'official_website',
    isAllowed: true,
    isSupported: true,
    hostname,
    fullUrl,
    reason: 'Official Company / Firm Career Page',
  };
}

function pushOption(options, seen, type, value, label) {
  if (!value) return;
  const key = `${type}::${value.toLowerCase().trim()}`;
  if (!seen.has(key)) {
    seen.add(key);
    options.push({ type, value, label });
  }
}

export function resolveJobApplicationState(job) {
  if (!job || typeof job !== 'object') {
    return {
      caseType: 'E',
      effectiveMethod: 'unavailable',
      options: [],
      primaryUrl: '',
      primaryEmail: '',
      needsManualVerification: true,
      detailsVerified: false,
      unavailableReason: 'Direct employer application details are unavailable.',
    };
  }

  const companyName = job.companyName || job.companyId?.name || '';
  const options = [];
  const seen = new Set();

  if (Array.isArray(job.applicationOptions)) {
    for (const opt of job.applicationOptions) {
      if (!opt || !opt.value) continue;
      if (opt.type === 'email') {
        const em = sanitizeEmail(opt.value);
        if (em) pushOption(options, seen, 'email', em, opt.label || 'Apply via Recruiter Email');
      } else {
        const ev = evaluateApplicationDestination(opt.value, companyName);
        if (ev.isAllowed && ev.isSupported) {
          const destType = ev.destinationType || opt.type || 'official_website';
          const defaultLabel =
            destType === 'google_form'
              ? 'Apply via Google Form'
              : destType === 'ats_portal'
              ? 'Apply via Employer Portal'
              : 'Apply on Official Career Page';
          pushOption(options, seen, destType, ev.fullUrl, opt.label || defaultLabel);
        }
      }
    }
  }

  const rawUrlCandidates = [
    { val: job.applicationFormUrl, hint: 'google_form' },
    { val: job.applicationPortalUrl, hint: 'ats_portal' },
    { val: job.officialApplicationUrl, hint: 'official_website' },
    { val: job.applicationLink || job.applicationUrl, hint: '' },
  ];

  if (!job.applicationLink && job.sourceUrl && job.applicationMethod !== 'internal') {
    rawUrlCandidates.push({ val: job.sourceUrl, hint: '' });
  }

  for (const cand of rawUrlCandidates) {
    const raw = String(cand.val || '').trim();
    if (!raw) continue;
    const ev = evaluateApplicationDestination(raw, companyName);
    if (ev.isAllowed && ev.isSupported) {
      const destType = ev.destinationType || cand.hint || 'official_website';
      const label =
        destType === 'google_form'
          ? 'Apply via Google Form'
          : destType === 'ats_portal'
          ? 'Apply via Employer Portal'
          : 'Apply on Official Career Page';
      pushOption(options, seen, destType, ev.fullUrl, label);
    }
  }

  const directEmail = sanitizeEmail(job.recruiterEmail);
  if (directEmail) {
    pushOption(options, seen, 'email', directEmail, 'Apply via Recruiter Email');
  }

  const desc = String(job.description || '');
  if (desc) {
    const descEmails = desc.match(EMAIL_IN_TEXT_REGEX) || [];
    for (const rawEm of descEmails) {
      const em = sanitizeEmail(rawEm);
      if (em) {
        pushOption(
          options,
          seen,
          'email',
          em,
          options.some((o) => o.type === 'email')
            ? `Apply via Alternate Email (${em})`
            : 'Apply via Recruiter Email'
        );
      }
    }
    const descUrls = desc.match(URL_IN_TEXT_REGEX) || [];
    for (const rawU of descUrls) {
      const cleanedU = rawU.replace(/[.,;:)\]}>'"]+$/, '');
      const ev = evaluateApplicationDestination(cleanedU, companyName);
      if (ev.isAllowed && ev.isSupported && ev.destinationType === 'google_form') {
        pushOption(options, seen, 'google_form', ev.fullUrl, 'Apply via Google Form');
      }
    }
  }

  const emailOpts = options.filter((o) => o.type === 'email');
  const urlOpts = options.filter((o) => o.type !== 'email');
  const primaryUrl = urlOpts[0]?.value || '';
  const primaryEmail = emailOpts[0]?.value || '';

  if (options.length > 1) {
    return {
      caseType: 'D',
      effectiveMethod: 'multiple',
      options,
      primaryUrl,
      primaryEmail,
      needsManualVerification: false,
      detailsVerified: true,
      unavailableReason: '',
    };
  }

  if (options.length === 1) {
    const only = options[0];
    if (only.type === 'email') {
      return {
        caseType: 'A',
        effectiveMethod: 'email',
        options,
        primaryUrl: '',
        primaryEmail: only.value,
        needsManualVerification: false,
        detailsVerified: true,
        unavailableReason: '',
      };
    }
    if (only.type === 'google_form') {
      return {
        caseType: 'B',
        effectiveMethod: 'external',
        options,
        primaryUrl: only.value,
        primaryEmail: '',
        needsManualVerification: false,
        detailsVerified: true,
        unavailableReason: '',
      };
    }
    return {
      caseType: 'C',
      effectiveMethod: 'external',
      options,
      primaryUrl: only.value,
      primaryEmail: '',
      needsManualVerification: false,
      detailsVerified: true,
      unavailableReason: '',
    };
  }

  const hasThirdPartySource =
    (job.sourceUrl && evaluateApplicationDestination(job.sourceUrl, companyName).status === 'BLOCKED_THIRD_PARTY_SOURCE') ||
    (job.applicationLink && evaluateApplicationDestination(job.applicationLink, companyName).status === 'BLOCKED_THIRD_PARTY_SOURCE') ||
    job.postingSource === 'sheets_automation' ||
    job.applicationMethod === 'unavailable';

  const isLegacyOrExplicitInternal =
    job.applicationMethod === 'internal' ||
    (!job.applicationMethod &&
      !String(job.applicationLink || '').trim() &&
      !String(job.recruiterEmail || '').trim() &&
      !String(job.sourceUrl || '').trim() &&
      !String(job.externalId || '').trim());

  if (
    isLegacyOrExplicitInternal &&
    !hasThirdPartySource &&
    (!job.postingSource || job.postingSource === 'employer_portal' || job.postingSource === 'seed')
  ) {
    return {
      caseType: 'INTERNAL',
      effectiveMethod: 'internal',
      options: [],
      primaryUrl: '',
      primaryEmail: '',
      needsManualVerification: false,
      detailsVerified: true,
      unavailableReason: '',
    };
  }

  return {
    caseType: 'E',
    effectiveMethod: 'unavailable',
    options: [],
    primaryUrl: '',
    primaryEmail: '',
    needsManualVerification: true,
    detailsVerified: false,
    unavailableReason: hasThirdPartySource
      ? 'Direct employer application details are unavailable (only a third-party post reference was found). This vacancy is flagged for verification.'
      : 'Direct employer application details are unavailable and this vacancy is flagged for verification.',
  };
}

const LEGACY_BLOCKED_AGGREGATOR_DOMAINS = [
  'caway.in',
  'naukri.com',
  'indeed.com',
  'indeed.co.in',
  'foundit.in',
  'monsterindia.com',
  'shine.com',
  'internshala.com',
  'freshersworld.com',
  'timesjobs.com',
  'instahyre.com',
  'hirist.com',
  'hirist.tech',
  'iimjobs.com',
  'glassdoor.com',
  'glassdoor.co.in',
  'simplyhired.com',
  'simplyhired.co.in',
  'jooble.org',
  'caclubindia.com',
  'casansaar.com',
  'taxguru.in',
  'cadwar.in',
  'unstop.com',
  'cutshort.io',
  'apna.co',
];

const LEGACY_BLOCKED_SHORTENER_DOMAINS = [
  'tinyurl.com',
  't.co',
  'cutt.ly',
  'rb.gy',
  'shorturl.at',
  'is.gd',
  'ow.ly',
  'rebrand.ly',
  'buff.ly',
];

function parseLegacyUrlDetails(urlStr) {
  if (!urlStr || typeof urlStr !== 'string') return null;
  let trimmed = urlStr.trim();
  if (!trimmed || /^(javascript|data|vbscript):/i.test(trimmed)) return null;
  if (!/^https?:\/\//i.test(trimmed)) {
    trimmed = 'https://' + trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    if (!parsed.hostname || !parsed.hostname.includes('.')) return null;
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return null;
    return {
      hostname: parsed.hostname.toLowerCase().replace(/^www\./, ''),
      pathname: (parsed.pathname || '/').toLowerCase(),
      fullUrl: parsed.href,
    };
  } catch {
    return null;
  }
}

/**
 * Preserves exact pre-Dec 21 destination validation for historical vacancies
 * created before 28 Dec 2026 00:00 IST.
 */
export function evaluateLegacyApplicationDestination(urlStr) {
  const parsed = parseLegacyUrlDetails(urlStr);
  if (!parsed) {
    return { isAllowed: false, isSupported: false, reason: 'Invalid URL' };
  }

  const { hostname, pathname, fullUrl } = parsed;
  if (
    LEGACY_BLOCKED_AGGREGATOR_DOMAINS.some((d) => isHostMatchingDomain(hostname, d)) ||
    LEGACY_BLOCKED_SHORTENER_DOMAINS.some((d) => isHostMatchingDomain(hostname, d))
  ) {
    return {
      isAllowed: false,
      isSupported: false,
      hostname,
      fullUrl,
      reason: 'Stored application URL points to a blocked aggregator or shortener domain.',
    };
  }

  let destinationType = 'company_website';
  if (
    isHostMatchingDomain(hostname, 'forms.gle') ||
    (isHostMatchingDomain(hostname, 'docs.google.com') && pathname.startsWith('/forms'))
  ) {
    destinationType = 'google_form';
  } else if (
    isHostMatchingDomain(hostname, 'forms.office.com') ||
    isHostMatchingDomain(hostname, 'forms.microsoft.com') ||
    isHostMatchingDomain(hostname, 'typeform.com') ||
    hostname.startsWith('forms.zoho')
  ) {
    destinationType = 'external_form';
  } else if (
    isHostMatchingDomain(hostname, 'linkedin.com') ||
    isHostMatchingDomain(hostname, 'lnkd.in')
  ) {
    destinationType = 'linkedin';
  } else if (SUPPORTED_ATS_DOMAINS.some((d) => isHostMatchingDomain(hostname, d))) {
    destinationType = 'ats_portal';
  }

  return {
    isAllowed: true,
    isSupported: true,
    hostname,
    fullUrl,
    destinationType,
    reason: 'Legacy application destination',
  };
}

/**
 * Preserves exact pre-Dec 21 (b461450) vacancy application channel resolution.
 */
export function resolveLegacyJobApplicationState(job) {
  if (!job || typeof job !== 'object') {
    return {
      effectiveMethod: 'internal',
      safeExternalUrl: '',
      recruiterEmail: '',
      hasValidRecruiterEmail: false,
      destinationType: 'platform_modal',
      buttonLabel: 'Apply on CA Dwar',
    };
  }

  const rawLink = String(
    job.applicationLink ||
      job.applicationUrl ||
      (job.applicationMethod === 'external' ? job.sourceUrl : '') ||
      ''
  ).trim();
  const destEval = rawLink ? evaluateLegacyApplicationDestination(rawLink) : null;
  const recruiterEmail = String(job.recruiterEmail || '').trim();
  const hasValidRecruiterEmail = Boolean(recruiterEmail && EMAIL_REGEX.test(recruiterEmail));

  if (destEval && destEval.isAllowed && destEval.isSupported) {
    return {
      effectiveMethod: 'external',
      safeExternalUrl: destEval.fullUrl,
      recruiterEmail,
      hasValidRecruiterEmail,
      destinationType: destEval.destinationType,
      buttonLabel:
        destEval.destinationType === 'google_form' || destEval.destinationType === 'external_form'
          ? 'Apply Now (Google Form) ↗'
          : destEval.destinationType === 'linkedin'
          ? 'Apply Now (LinkedIn) ↗'
          : 'Apply Now ↗',
    };
  }

  if (hasValidRecruiterEmail || job.applicationMethod === 'email') {
    return {
      effectiveMethod: 'email',
      safeExternalUrl: '',
      recruiterEmail,
      hasValidRecruiterEmail,
      destinationType: 'recruiter_email',
      buttonLabel: 'Apply via Email',
    };
  }

  if (job.applicationMethod === 'external') {
    return {
      effectiveMethod: 'external',
      safeExternalUrl: '',
      recruiterEmail,
      hasValidRecruiterEmail,
      destinationType: 'company_website',
      buttonLabel: 'Apply Now ↗',
    };
  }

  return {
    effectiveMethod: 'internal',
    safeExternalUrl: '',
    recruiterEmail,
    hasValidRecruiterEmail,
    destinationType: 'platform_modal',
    buttonLabel: 'Apply on CA Dwar',
  };
}
