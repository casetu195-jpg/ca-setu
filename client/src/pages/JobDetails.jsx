import React, { useState, useEffect, useRef } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useJobs } from '../context/JobContext';
import { useAuth } from '../context/AuthContext';
import { jobsAPI } from '../services/api';
import VerifiedBadge from '../components/common/VerifiedBadge';
import ApplicationModal from '../components/common/ApplicationModal';
import SEO from '../components/common/SEO';
import { formatStipend, formatDate } from '../utils/helpers';
import { trackJobView, trackApplyNowClick } from '../utils/analytics';
import {
  evaluateApplicationDestination,
  isNewApplicationSystemJob,
  resolveJobApplicationState,
  resolveLegacyJobApplicationState,
} from '../utils/applicationDestination';
import {
  MapPin,
  Building2,
  Calendar,
  Clock,
  Briefcase,
  GraduationCap,
  Bookmark,
  Share2,
  CheckCircle,
  AlertCircle,
  ChevronRight,
  ShieldCheck,
  Users,
  Send,
  ExternalLink,
  Mail,
  Copy,
  Check,
  Layers,
  FileText,
  CheckCircle2,
  ArrowRight,
  X,
} from 'lucide-react';

function createClickIdempotencyKey() {
  try {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return `clk_${crypto.randomUUID()}`;
    }
  } catch {}
  return `clk_${Date.now()}_${Math.random().toString(36).slice(2, 12)}`;
}

export default function JobDetails() {
  const { id } = useParams();
  const { getJobById, getCompanyById, isJobSaved, toggleSaveJob, hasApplied, trackApplyClick } = useJobs();
  const { user } = useAuth();

  const [localJob, setLocalJob] = useState(() => getJobById(id));
  const [loading, setLoading] = useState(!localJob);
  const [isApplyModalOpen, setIsApplyModalOpen] = useState(false);
  const [copyAlert, setCopyAlert] = useState(false);
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [copiedEmailBody, setCopiedEmailBody] = useState(false);
  const [emailInitiated, setEmailInitiated] = useState(false);
  const [emailFallbackInfo, setEmailFallbackInfo] = useState(null);
  const [isTrackingApply, setIsTrackingApply] = useState(false);
  const [applyTrackError, setApplyTrackError] = useState('');
  const [popupFallbackUrl, setPopupFallbackUrl] = useState('');
  const pendingClickRef = useRef({ key: '', channel: '', destination: '', jobId: '' });
  const emailClickLockRef = useRef({ email: '', timestamp: 0 });
  const trackedJobIdRef = useRef(null);

  useEffect(() => {
    setEmailFallbackInfo(null);
    setEmailInitiated(false);
    setApplyTrackError('');
    setPopupFallbackUrl('');
  }, [id]);

  // Fallback direct fetch if job not in memory/cached context
  useEffect(() => {
    const found = getJobById(id);
    if (found) {
      setLocalJob(found);
      setLoading(false);
    } else {
      setLoading(true);
      jobsAPI
        .getJobById(id)
        .then((res) => {
          if (res.data?.success && res.data.job) {
            setLocalJob(res.data.job);
          }
        })
        .catch(() => {})
        .finally(() => setLoading(false));
    }
  }, [id, getJobById]);

  const job = localJob;

  // Track unique job listing view once per visited job record
  useEffect(() => {
    if (loading || !job) return;
    const jobKey = String(job.id || job._id || id || '');
    if (!jobKey || trackedJobIdRef.current === jobKey) return;
    trackedJobIdRef.current = jobKey;
    trackJobView(job);
  }, [loading, job, id]);

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-20 text-center space-y-4">
        <div className="w-10 h-10 border-4 border-[#102A43] border-t-transparent rounded-full animate-spin mx-auto" />
        <p className="text-sm font-semibold text-slate-600">Loading opportunity details...</p>
      </div>
    );
  }

  if (!job) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16 text-center space-y-4">
        <SEO
          title="Opportunity Not Available | CA Dwar"
          description="This opportunity has expired or is no longer accepting applications on CA Dwar."
          canonicalPath={`/jobs/${id}`}
          noindex={true}
        />
        <h2 className="text-2xl font-bold text-[#102A43]">Opportunity Not Found</h2>
        <p className="text-sm text-slate-600">
          The requested job vacancy might have expired or been removed by the employer.
        </p>
        <Link
          to="/articleship"
          className="inline-block px-5 py-2.5 bg-[#102A43] text-white text-sm font-semibold rounded-xl"
        >
          Browse Active Openings
        </Link>
      </div>
    );
  }

  const rawCompany = getCompanyById(job.companyId?._id || job.companyId?.id || job.companyId);
  const company = rawCompany || (job.companyId && typeof job.companyId === 'object' ? job.companyId : {
    name: job.companyName || 'Verified Partner Firm',
    isVerified: true,
    city: job.city || 'Mumbai',
    description: 'Prominent financial services & accounting firm.',
    address: 'Mumbai, India',
    website: 'https://cadwar.in',
  });

  const displayName = job.companyName || company.name || 'Hiring Firm';

  // Check if vacancy is expired
  const isExpired =
    job.status !== 'Published' ||
    (job.expiresAt && new Date(job.expiresAt) < new Date());

  // Gate new Cases A-E resolver & verification UI strictly to vacancies created
  // from 28 Dec 2026 00:00 IST onwards; all earlier vacancies follow exact pre-Dec 21 behavior.
  const isNewPipelineJob = isNewApplicationSystemJob(job);
  const legacyState = !isNewPipelineJob ? resolveLegacyJobApplicationState(job) : null;
  const appState = isNewPipelineJob
    ? resolveJobApplicationState(job)
    : {
        caseType: 'LEGACY',
        effectiveMethod: legacyState.effectiveMethod,
        options: [],
        primaryUrl: legacyState.safeExternalUrl,
        primaryEmail: legacyState.recruiterEmail,
        needsManualVerification: false,
        detailsVerified: true,
        unavailableReason: '',
      };
  const appMethod = appState.effectiveMethod; // new: 'external'|'email'|'multiple'|'internal'|'unavailable'; legacy: 'external'|'email'|'internal'
  const safeExternalUrl = appState.primaryUrl;
  const activeEmail = appState.primaryEmail;
  const singleOpt = isNewPipelineJob && appState.options.length === 1 ? appState.options[0] : null;
  const destEval =
    safeExternalUrl && isNewPipelineJob
      ? evaluateApplicationDestination(safeExternalUrl, displayName)
      : null;

  let externalButtonLabel = isNewPipelineJob
    ? 'Apply on Employer Site ↗'
    : legacyState?.buttonLabel || 'Apply Now ↗';
  let mobileExternalButtonLabel = 'Apply Now ↗';
  let destinationHint = isNewPipelineJob
    ? ''
    : "Your Apply Now click is recorded on CA Dwar before continuing to the employer's destination.";

  if (isNewPipelineJob) {
    if (singleOpt?.type === 'google_form') {
      externalButtonLabel = 'Apply via Google Form ↗';
      mobileExternalButtonLabel = 'Google Form ↗';
      destinationHint = 'Opens the employer application form directly in a new tab.';
    } else if (singleOpt?.type === 'ats_portal') {
      externalButtonLabel = 'Apply via Employer Portal ↗';
      mobileExternalButtonLabel = 'Apply Portal ↗';
      destinationHint = destEval?.hostname
        ? `Opens employer recruitment portal on ${destEval.hostname}.`
        : 'Opens employer recruitment portal directly.';
    } else if (singleOpt?.type === 'official_website') {
      externalButtonLabel = 'Apply on Official Career Page ↗';
      mobileExternalButtonLabel = 'Career Page ↗';
      destinationHint = destEval?.hostname
        ? `Opens the official employer page on ${destEval.hostname}.`
        : 'Opens the employer career page directly.';
    }
  }

  const EMAIL_ADDRESS_PATTERN = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;

  const buildEmailLinks = (targetEmail) => {
    const emailAddr = String(targetEmail || activeEmail || '')
      .replace(/^mailto:/i, '')
      .replace(/[\r\n]+/g, '')
      .trim();

    if (!EMAIL_ADDRESS_PATTERN.test(emailAddr)) {
      return { emailAddr: '', mailtoHref: '', gmailWebHref: '', rawSubject: '', rawBody: '' };
    }

    const safeTitle = String(job.title || 'CA Opportunity').trim().slice(0, 120);
    const safeCompany = String(displayName || 'Hiring Team').trim().slice(0, 100);
    const refId = String(job.id || job._id || id || '').trim();
    const rawSubject = `Application for ${safeTitle} - ${safeCompany}`;
    const rawBody = `Dear Hiring Team at ${safeCompany},\n\nI am writing to express my interest in applying for the ${safeTitle} vacancy listed on CA Dwar (Ref: ${refId}).\n\nKey Details:\n- Name: ${user?.name || '[Your Name]'}\n- Contact: ${user?.phone || '[Contact Number]'}\n- Email: ${user?.email || '[Your Email]'}\n\nPlease let me know the next steps in the application process.\n\nBest regards,\n${user?.name || '[Your Name]'}`;
    const subject = encodeURIComponent(rawSubject);
    const body = encodeURIComponent(rawBody);
    return {
      emailAddr,
      rawSubject,
      rawBody,
      mailtoHref: `mailto:${emailAddr}?subject=${subject}&body=${body}`,
      gmailWebHref: `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(emailAddr)}&su=${subject}&body=${body}`,
    };
  };

  const { mailtoHref: activeMailtoHref, gmailWebHref } = buildEmailLinks(activeEmail);

  // Never block native <a href="mailto:..."> browser navigation; record analytics/backend click in background.
  const handleEmailMailtoClick = (e, selectedEmail = activeEmail) => {
    if (isExpired) {
      e?.preventDefault();
      return;
    }

    const emailLinks = buildEmailLinks(selectedEmail || activeEmail);
    if (!emailLinks.emailAddr || !emailLinks.mailtoHref) {
      e?.preventDefault();
      setApplyTrackError('Recruiter email address is invalid or unavailable for this listing.');
      return;
    }

    setEmailInitiated(true);
    setEmailFallbackInfo(emailLinks);
    setApplyTrackError('');

    const targetJobId = String(job.id || job._id || id || '').trim();
    if (!targetJobId) return;

    const now = Date.now();
    if (
      emailClickLockRef.current.email === emailLinks.emailAddr &&
      now - emailClickLockRef.current.timestamp < 1500
    ) {
      return;
    }
    emailClickLockRef.current = { email: emailLinks.emailAddr, timestamp: now };

    const idempotencyKey = createClickIdempotencyKey();
    trackApplyNowClick({
      job,
      method: 'email',
      destinationType: 'mailto',
    });

    trackApplyClick({
      jobId: targetJobId,
      actionChannel: 'email_mailto',
      idempotencyKey,
      destinationUrl: emailLinks.emailAddr,
      keepalive: true,
    })
      .then((res) => {
        if (res?.success && typeof res.applicantCount === 'number') {
          setLocalJob((prev) =>
            prev ? { ...prev, applicantCount: res.applicantCount } : prev
          );
        }
      })
      .catch(() => {});
  };

  const handleCopyEmail = (e, targetEmail = activeEmail) => {
    e?.preventDefault();
    if (targetEmail && navigator.clipboard) {
      navigator.clipboard.writeText(targetEmail);
      setCopiedEmail(true);
      setTimeout(() => setCopiedEmail(false), 2500);
    }
  };

  const handleTrackedApply = async (e, actionChannel = 'external_link', selectedDestination = '') => {
    e?.preventDefault();
    if (isExpired || isTrackingApply) return;

    const targetJobId = String(job.id || job._id || id || '').trim();
    if (!targetJobId) return;

    const normalizedDest = String(selectedDestination || '').trim();

    // Preserve the exact same idempotencyKey when retrying a failed attempt for this click action
    let idempotencyKey = '';
    if (
      pendingClickRef.current.key &&
      pendingClickRef.current.jobId === targetJobId &&
      pendingClickRef.current.channel === actionChannel &&
      (pendingClickRef.current.destination || '') === normalizedDest
    ) {
      idempotencyKey = pendingClickRef.current.key;
    } else {
      idempotencyKey = createClickIdempotencyKey();
      pendingClickRef.current = {
        key: idempotencyKey,
        channel: actionChannel,
        destination: normalizedDest,
        jobId: targetJobId,
      };
    }

    setIsTrackingApply(true);
    setApplyTrackError('');
    setPopupFallbackUrl('');

    const res = await trackApplyClick({
      jobId: targetJobId,
      actionChannel,
      idempotencyKey,
      ...(isNewPipelineJob ? { destinationUrl: normalizedDest } : {}),
    });

    setIsTrackingApply(false);

    if (!res?.success) {
      setApplyTrackError(
        res?.message || 'Unable to record your Apply Now action. Please retry before continuing.'
      );
      return;
    }

    // Clear pending key after confirmed backend persistence
    pendingClickRef.current = { key: '', channel: '', destination: '', jobId: '' };

    if (typeof res.applicantCount === 'number') {
      setLocalJob((prev) =>
        prev ? { ...prev, applicantCount: res.applicantCount } : prev
      );
    }

    const gaMethod = actionChannel === 'external_link' ? 'external' : 'email';
    const gaDestType =
      actionChannel === 'email_gmail'
        ? 'gmail_web'
        : actionChannel === 'email_mailto'
        ? 'mailto'
        : destEval?.reason || legacyState?.destinationType || 'external_url';

    trackApplyNowClick({
      job,
      method: gaMethod,
      destinationType: gaDestType,
    });

    if (actionChannel === 'email_mailto') {
      setEmailInitiated(true);
      const emailLinks = buildEmailLinks(selectedDestination || activeEmail);
      window.location.href = isNewPipelineJob
        ? emailLinks.mailtoHref
        : res.redirectUrl || emailLinks.mailtoHref || `mailto:${activeEmail || ''}`;
      return;
    }

    const emailLinks = buildEmailLinks(selectedDestination || activeEmail);
    const targetUrl =
      actionChannel === 'email_gmail'
        ? emailLinks.gmailWebHref || res.redirectUrl
        : isNewPipelineJob
        ? selectedDestination || res.redirectUrl || safeExternalUrl
        : res.redirectUrl || safeExternalUrl;

    if (!targetUrl) {
      setApplyTrackError('Application destination link is unavailable.');
      return;
    }

    const openedWindow = window.open(targetUrl, '_blank', 'noopener,noreferrer');
    if (!openedWindow || openedWindow.closed || typeof openedWindow.closed === 'undefined') {
      setPopupFallbackUrl(targetUrl);
    }
  };

  const handleOpenInternalApply = () => {
    trackApplyNowClick({
      job,
      method: 'internal',
      destinationType: 'platform_modal',
    });
    setIsApplyModalOpen(true);
  };

  const isSaved = isJobSaved(job.id || job._id);
  const alreadyApplied = hasApplied(job.id || job._id, user?.id, user?.email);

  // Regex extractions for structured fields from description if not stored separately
  const extractedJoiningDate =
    job.joiningDate ||
    job.description?.match(/Joining Date:\s*([^\n\r]+)/i)?.[1]?.trim() ||
    null;

  const extractedDeadline =
    job.applicationDeadline ||
    job.description?.match(/Application Deadline:\s*([^\n\r]+)/i)?.[1]?.trim() ||
    job.deadline ||
    null;

  const candidateProfileMatch = job.description?.match(
    /(?:Candidate Profile|Candidate Requirements):\s*([\s\S]*?)(?=\n\s*(?:Application Instructions|Application Email|CA Dwar|Important Note|$))/i
  );
  const candidateProfileText = candidateProfileMatch ? candidateProfileMatch[1].trim() : null;

  const appInstructionsMatch = job.description?.match(
    /Application Instructions:\s*([\s\S]*?)(?=\n\s*(?:Application Email|CA Dwar|Important Note|$))/i
  );
  const appInstructionsText = appInstructionsMatch ? appInstructionsMatch[1].trim() : null;

  const cleanDescription = (job.description || '').replace(/\s+/g, ' ').trim();
  const seoTitle = `${job.title} at ${displayName} | CA Dwar`;
  const seoDescription =
    cleanDescription.length > 155
      ? `${cleanDescription.substring(0, 152)}...`
      : cleanDescription || `Apply for ${job.title} vacancy at ${displayName} on CA Dwar.`;

  const jobPostingJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'JobPosting',
    title: job.title,
    description: job.description || seoDescription,
    datePosted: job.createdAt ? new Date(job.createdAt).toISOString() : new Date().toISOString(),
    validThrough: job.expiresAt ? new Date(job.expiresAt).toISOString() : undefined,
    employmentType: job.category === 'ca-jobs' ? 'FULL_TIME' : 'INTERN',
    hiringOrganization: {
      '@type': 'Organization',
      name: displayName,
      sameAs: company.website && !company.website.includes('casetu.com') ? company.website : 'https://cadwar.in',
      logo: 'https://cadwar.in/favicon-512x512.png',
    },
    jobLocation: {
      '@type': 'Place',
      address: {
        '@type': 'PostalAddress',
        addressLocality: job.city || 'India',
        addressCountry: 'IN',
      },
    },
    baseSalary:
      job.stipendMin && job.stipendMax
        ? {
            '@type': 'MonetaryAmount',
            currency: 'INR',
            value: {
              '@type': 'QuantitativeValue',
              minValue: job.stipendMin,
              maxValue: job.stipendMax,
              unitText: job.stipendPeriod === 'Per Annum' ? 'YEAR' : 'MONTH',
            },
          }
        : undefined,
  };

  const handleShare = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(window.location.href);
      setCopyAlert(true);
      setTimeout(() => setCopyAlert(false), 2500);
    }
  };

  const getCategoryLink = () => {
    if (job.category === 'industrial-training') return '/industrial-training';
    if (job.category === 'ca-jobs') return '/ca-jobs';
    return '/articleship';
  };

  const categoryLabel =
    job.category === 'industrial-training'
      ? 'CA Industrial Training'
      : job.category === 'ca-jobs'
      ? 'CA Qualified Job'
      : 'CA Articleship';

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6 pb-24 md:pb-12">
      <SEO
        title={seoTitle}
        description={seoDescription}
        canonicalPath={`/jobs/${job.id || job._id || id}`}
        jsonLd={jobPostingJsonLd}
      />

      {/* Breadcrumb Navigation */}
      <nav className="flex items-center gap-1.5 text-xs text-slate-500 overflow-x-auto whitespace-nowrap">
        <Link to="/" className="hover:text-[#176B87]">Home</Link>
        <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
        <Link to={getCategoryLink()} className="hover:text-[#176B87]">
          {categoryLabel}
        </Link>
        <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
        <span className="text-[#102A43] font-semibold truncate max-w-xs">{job.title}</span>
      </nav>

      {/* Copy link toast */}
      {copyAlert && (
        <div className="fixed top-20 right-6 z-50 bg-[#102A43] text-white px-4 py-2 rounded-xl shadow-lg text-xs font-semibold animate-in fade-in">
          Link copied to clipboard!
        </div>
      )}

      {/* PART 2.A: Top Job Summary Section */}
      <div className="bg-white border border-[#D9E2EC] rounded-2xl p-6 sm:p-8 shadow-xs">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="flex items-start gap-4 sm:gap-5">
            {/* Company Logo / Avatar Fallback */}
            <div className="w-16 h-16 rounded-xl bg-[#F0F7FF] border border-[#D9E2EC] flex items-center justify-center font-black text-xl text-[#102A43] shrink-0 overflow-hidden shadow-2xs">
              {company.logo ? (
                <img
                  src={company.logo}
                  alt={displayName}
                  className="w-full h-full object-cover"
                  onError={(e) => {
                    e.target.style.display = 'none';
                    e.target.nextSibling.style.display = 'block';
                  }}
                />
              ) : null}
              <span className={company.logo ? 'hidden' : 'block'}>
                {displayName.slice(0, 2).toUpperCase()}
              </span>
            </div>

            <div className="space-y-2">
              <div className="flex items-center flex-wrap gap-2">
                <Link
                  to={getCategoryLink()}
                  className="text-[11px] font-bold uppercase tracking-wider text-[#102A43] bg-[#F0F7FF] px-2.5 py-0.5 rounded-full border border-[#D9E2EC] hover:bg-[#E2E8F0] transition-colors"
                >
                  {categoryLabel}
                </Link>
                {company.isVerified && <VerifiedBadge size="sm" />}
                {(job.isAdminVerified || job.postedByRole === 'admin') && (
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200 shadow-2xs">
                    <CheckCircle className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Verified by CA Dwar Admin</span>
                  </span>
                )}
                {isExpired && (
                  <span className="text-[11px] font-bold uppercase tracking-wider text-rose-700 bg-rose-50 px-2.5 py-0.5 rounded-full border border-rose-200">
                    Closed
                  </span>
                )}
              </div>

              <h1 className="text-xl sm:text-2xl font-black text-[#102A43] leading-snug">
                {job.title}
              </h1>

              <div className="flex items-center flex-wrap gap-2 sm:gap-3 text-xs sm:text-sm text-slate-600">
                <span className="font-bold text-slate-900">{displayName}</span>
                <span>·</span>
                <span className="flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-slate-400" />
                  {job.city || 'India'} {job.workMode ? `(${job.workMode})` : ''}
                </span>
                <span>·</span>
                <span className="font-bold text-[#102A43]">
                  {formatStipend(job)}
                </span>
              </div>
            </div>
          </div>

          {/* Top Header Actions: Prominent Apply Button + Share + Save */}
          <div className="flex items-center gap-3 shrink-0 self-stretch sm:self-auto justify-end border-t lg:border-t-0 pt-4 lg:pt-0 border-slate-100">
            <button
              onClick={handleShare}
              title="Share Opportunity"
              className="p-3 rounded-xl border border-[#D9E2EC] text-slate-600 hover:bg-slate-50 transition-colors"
            >
              <Share2 className="w-4 h-4" />
            </button>
            <button
              onClick={() => toggleSaveJob(job.id || job._id)}
              title={isSaved ? 'Saved' : 'Save'}
              className="p-3 rounded-xl border border-[#D9E2EC] text-slate-600 hover:bg-slate-50 transition-colors"
            >
              <Bookmark className={`w-4 h-4 ${isSaved ? 'fill-[#102A43] text-[#102A43]' : ''}`} />
            </button>

            {/* Prominent Header Apply Button */}
            {isExpired ? (
              <button
                disabled
                className="px-6 py-3 bg-slate-200 text-slate-500 font-bold text-xs rounded-xl cursor-not-allowed"
              >
                Applications Closed
              </button>
            ) : appMethod === 'multiple' ? (
              <a
                href="#apply-options-panel"
                className="px-5 py-3 bg-[#102A43] hover:bg-[#0F2642] text-white font-bold text-xs rounded-xl shadow-xs transition-colors flex items-center gap-2"
              >
                <Layers className="w-4 h-4" />
                <span>Apply Options ({appState.options.length})</span>
              </a>
            ) : appMethod === 'external' ? (
              safeExternalUrl ? (
                <a
                  href={safeExternalUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={(e) => handleTrackedApply(e, 'external_link', isNewPipelineJob ? safeExternalUrl : '')}
                  aria-disabled={isTrackingApply}
                  className={`px-6 py-3 bg-[#102A43] hover:bg-[#0F2642] text-white font-bold text-xs rounded-xl shadow-xs transition-colors flex items-center gap-2 ${
                    isTrackingApply ? 'opacity-70 pointer-events-none' : ''
                  }`}
                >
                  <ExternalLink className="w-4 h-4" />
                  <span>{isTrackingApply ? 'Recording...' : externalButtonLabel}</span>
                </a>
              ) : !isNewPipelineJob ? (
                <button
                  type="button"
                  disabled
                  className="px-6 py-3 bg-slate-200 text-slate-500 font-bold text-xs rounded-xl cursor-not-allowed"
                >
                  Application Link Unavailable
                </button>
              ) : null
            ) : appMethod === 'email' ? (
              !isNewPipelineJob ? (
                <button
                  type="button"
                  disabled={isTrackingApply}
                  onClick={(e) => handleTrackedApply(e, 'email_mailto')}
                  className="px-6 py-3 bg-[#102A43] hover:bg-[#0F2642] text-white font-bold text-xs rounded-xl shadow-xs transition-colors flex items-center gap-2 disabled:opacity-70 cursor-pointer"
                >
                  <Mail className="w-4 h-4" />
                  <span>{isTrackingApply ? 'Recording...' : 'Apply via Email'}</span>
                </button>
              ) : activeMailtoHref ? (
                <a
                  href={activeMailtoHref}
                  onClick={(e) => handleEmailMailtoClick(e, activeEmail)}
                  className="px-6 py-3 bg-[#102A43] hover:bg-[#0F2642] text-white font-bold text-xs rounded-xl shadow-xs transition-colors flex items-center gap-2 cursor-pointer"
                >
                  <Mail className="w-4 h-4" />
                  <span>Apply via Email</span>
                </a>
              ) : (
                <span className="px-4 py-2.5 bg-amber-50 border border-amber-300 text-amber-900 font-bold text-xs rounded-xl">
                  Recruiter Email Unavailable
                </span>
              )
            ) : appMethod === 'unavailable' ? (
              <a
                href="#apply-options-panel"
                className="px-4 py-2.5 bg-amber-50 border border-amber-300 text-amber-900 font-bold text-xs rounded-xl flex items-center gap-1.5"
              >
                <AlertCircle className="w-4 h-4 text-amber-700" />
                <span>Direct Link Verification Needed</span>
              </a>
            ) : alreadyApplied ? (
              <span className="px-5 py-3 bg-emerald-50 text-emerald-800 border border-emerald-200 font-bold text-xs rounded-xl flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span>Application Submitted ✓</span>
              </span>
            ) : (
              <button
                onClick={handleOpenInternalApply}
                className="px-6 py-3 bg-[#102A43] hover:bg-[#0F2642] text-white font-bold text-xs rounded-xl shadow-xs transition-colors flex items-center gap-2"
              >
                <Send className="w-4 h-4" />
                <span>Apply on CA Dwar</span>
              </button>
            )}
          </div>
        </div>

        {/* PART 2.B: Individual Information Cards Grid (8 Key Attributes) */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4 mt-8 pt-6 border-t border-slate-100">
          {/* 1. Number of Vacancies */}
          <div className="bg-[#F7F8FA] border border-[#E2E8F0] rounded-xl p-3.5 space-y-1">
            <div className="flex items-center gap-1.5 text-slate-500 text-[11px] font-semibold uppercase tracking-wider">
              <Users className="w-3.5 h-3.5 text-[#102A43]" />
              <span>Vacancies</span>
            </div>
            <p className="font-bold text-xs sm:text-sm text-[#102A43]">
              {job.openVacancies ? `${job.openVacancies} Openings` : 'Not Specified'}
            </p>
          </div>

          {/* 2. Stipend or Salary (clearly distinguishing monthly vs annual) */}
          <div className="bg-[#F7F8FA] border border-[#E2E8F0] rounded-xl p-3.5 space-y-1">
            <div className="flex items-center gap-1.5 text-slate-500 text-[11px] font-semibold uppercase tracking-wider">
              <Building2 className="w-3.5 h-3.5 text-[#102A43]" />
              <span>{job.stipendPeriod === 'Per Annum' ? 'Annual Compensation' : 'Monthly Stipend'}</span>
            </div>
            <p className="font-bold text-xs sm:text-sm text-[#102A43]">
              {formatStipend(job)}
            </p>
          </div>

          {/* 3. Job Role / Position */}
          <div className="bg-[#F7F8FA] border border-[#E2E8F0] rounded-xl p-3.5 space-y-1">
            <div className="flex items-center gap-1.5 text-slate-500 text-[11px] font-semibold uppercase tracking-wider">
              <Briefcase className="w-3.5 h-3.5 text-[#102A43]" />
              <span>Role / Position</span>
            </div>
            <p className="font-bold text-xs sm:text-sm text-[#102A43] truncate" title={job.title}>
              {job.title}
            </p>
          </div>

          {/* 4. Location & Work Mode */}
          <div className="bg-[#F7F8FA] border border-[#E2E8F0] rounded-xl p-3.5 space-y-1">
            <div className="flex items-center gap-1.5 text-slate-500 text-[11px] font-semibold uppercase tracking-wider">
              <MapPin className="w-3.5 h-3.5 text-[#102A43]" />
              <span>Location & Mode</span>
            </div>
            <p className="font-bold text-xs sm:text-sm text-[#102A43]">
              {job.city || 'India'} {job.workMode ? `(${job.workMode})` : ''}
            </p>
          </div>

          {/* 5. Department / Domain */}
          <div className="bg-[#F7F8FA] border border-[#E2E8F0] rounded-xl p-3.5 space-y-1">
            <div className="flex items-center gap-1.5 text-slate-500 text-[11px] font-semibold uppercase tracking-wider">
              <Layers className="w-3.5 h-3.5 text-[#102A43]" />
              <span>Domain / Function</span>
            </div>
            <p className="font-bold text-xs sm:text-sm text-[#102A43] truncate" title={job.domain || 'Finance'}>
              {job.domain || 'Finance & Accounting'}
            </p>
          </div>

          {/* 6. Eligibility Criteria */}
          <div className="bg-[#F7F8FA] border border-[#E2E8F0] rounded-xl p-3.5 space-y-1">
            <div className="flex items-center gap-1.5 text-slate-500 text-[11px] font-semibold uppercase tracking-wider">
              <GraduationCap className="w-3.5 h-3.5 text-[#102A43]" />
              <span>Eligibility</span>
            </div>
            <p className="font-bold text-[11px] sm:text-xs text-[#102A43] leading-snug">
              {job.category === 'industrial-training'
                ? 'CA Finalist with min 12m articleship'
                : job.eligibility || (job.requiredGroups ? `${job.requiredGroups} Cleared` : 'CA Inter Cleared')}
            </p>
          </div>

          {/* 7. Joining Date (from field or extracted) */}
          <div className="bg-[#F7F8FA] border border-[#E2E8F0] rounded-xl p-3.5 space-y-1">
            <div className="flex items-center gap-1.5 text-slate-500 text-[11px] font-semibold uppercase tracking-wider">
              <Calendar className="w-3.5 h-3.5 text-[#102A43]" />
              <span>Expected Joining</span>
            </div>
            <p className="font-bold text-xs sm:text-sm text-[#102A43]">
              {extractedJoiningDate || 'Immediate / As per ICAI'}
            </p>
          </div>

          {/* 8. Application Deadline */}
          <div className="bg-[#F7F8FA] border border-[#E2E8F0] rounded-xl p-3.5 space-y-1">
            <div className="flex items-center gap-1.5 text-slate-500 text-[11px] font-semibold uppercase tracking-wider">
              <Clock className="w-3.5 h-3.5 text-[#854D0E]" />
              <span>Application Deadline</span>
            </div>
            <p className="font-bold text-xs sm:text-sm text-[#854D0E]">
              {extractedDeadline || 'Active Opportunity'}
            </p>
          </div>
        </div>
      </div>

      {(applyTrackError || popupFallbackUrl) && (
        <div className="space-y-2">
          {applyTrackError && (
            <div className="p-4 bg-rose-50 border border-rose-200 rounded-2xl text-xs text-rose-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2 font-semibold">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{applyTrackError}</span>
              </div>
              <button
                type="button"
                disabled={isTrackingApply}
                onClick={(e) =>
                  handleTrackedApply(
                    e,
                    pendingClickRef.current.channel ||
                      (appMethod === 'email' ? 'email_mailto' : 'external_link'),
                    pendingClickRef.current.destination || ''
                  )
                }
                className="px-4 py-2 bg-rose-700 hover:bg-rose-800 text-white font-bold rounded-xl shrink-0 cursor-pointer disabled:opacity-60"
              >
                {isTrackingApply ? 'Retrying...' : 'Retry & Open Application'}
              </button>
            </div>
          )}
          {popupFallbackUrl && (
            <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-2xl text-xs text-emerald-900 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <span className="font-semibold">
                Your Apply Now click is recorded! If your browser blocked the new tab, click here to continue:
              </span>
              <a
                href={popupFallbackUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="px-4 py-2 bg-[#102A43] text-white font-bold rounded-xl shrink-0 text-center"
              >
                Open Employer Application Portal ↗
              </a>
            </div>
          )}
        </div>
      )}

      {/* Main Grid: Description & Structured Content (Left) + Sticky Application Panel (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
        {/* Left Column: PART 2.C - Organized Job Description */}
        <div className="lg:col-span-2 min-w-0 space-y-6">
          {/* Section 1: About the Role */}
          <div className="bg-white border border-[#D9E2EC] rounded-2xl p-6 sm:p-7 shadow-xs space-y-4">
            <h2 className="text-lg font-bold text-[#102A43] flex items-center gap-2">
              <Briefcase className="w-5 h-5 text-[#102A43]" />
              <span>About the Role</span>
            </h2>
            <div className="text-sm text-slate-700 leading-relaxed whitespace-pre-line [overflow-wrap:anywhere] font-normal space-y-2">
              {job.description}
            </div>
          </div>

          {/* Section 2: Key Responsibilities (if available) */}
          {job.responsibilities && job.responsibilities.length > 0 && (
            <div className="bg-white border border-[#D9E2EC] rounded-2xl p-6 sm:p-7 shadow-xs space-y-4">
              <h2 className="text-lg font-bold text-[#102A43] flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-[#102A43]" />
                <span>Key Responsibilities</span>
              </h2>
              <ul className="space-y-2.5">
                {job.responsibilities.map((resp, i) => (
                  <li key={i} className="flex items-start gap-2.5 text-sm text-slate-700">
                    <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    <span>{resp}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Section 3: Candidate Profile (if extracted or available) */}
          {candidateProfileText && (
            <div className="bg-white border border-[#D9E2EC] rounded-2xl p-6 sm:p-7 shadow-xs space-y-4">
              <h2 className="text-lg font-bold text-[#102A43] flex items-center gap-2">
                <Users className="w-5 h-5 text-[#102A43]" />
                <span>Candidate Profile & Prerequisites</span>
              </h2>
              <div className="text-sm text-slate-700 leading-relaxed whitespace-pre-line [overflow-wrap:anywhere] bg-[#F7F8FA] border border-[#E2E8F0] rounded-xl p-4">
                {candidateProfileText}
              </div>
            </div>
          )}

          {/* Section 4: Eligibility and Platform Screening Requirements */}
          <div className="bg-white border border-[#D9E2EC] rounded-2xl p-6 sm:p-7 shadow-xs space-y-4">
            <h2 className="text-lg font-bold text-[#102A43] flex items-center gap-2">
              <GraduationCap className="w-5 h-5 text-[#102A43]" />
              <span>Eligibility & Screening Guidelines</span>
            </h2>

            <div className="space-y-3">
              {job.category === 'industrial-training' ? (
                <div className="p-4 bg-[#F0F7FF] border border-[#D9E2EC] rounded-xl space-y-1">
                  <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#102A43]">
                    <span>CA Dwar Platform Screening Standard</span>
                  </div>
                  <p className="text-sm font-bold text-[#102A43]">
                    CA Finalist with min 12 months of completed articleship
                  </p>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Mandatory practical training guideline as per ICAI Industrial Training regulations.
                  </p>
                </div>
              ) : (
                <div className="p-4 bg-[#F7F8FA] border border-[#E2E8F0] rounded-xl space-y-1">
                  <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-600">
                    <span>Standard Eligibility</span>
                  </div>
                  <p className="text-sm font-bold text-[#102A43]">
                    {job.eligibility || (job.category === 'ca-jobs' ? 'Qualified Chartered Accountant' : 'CA Intermediate cleared')}
                  </p>
                </div>
              )}

              {(job.requiredGroups || (job.attempts && job.attempts !== 'Any')) && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  {job.requiredGroups && (
                    <div className="p-3 bg-white border border-[#E2E8F0] rounded-xl">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block mb-0.5">
                        Required Groups
                      </span>
                      <span className="text-xs sm:text-sm font-bold text-[#102A43]">{job.requiredGroups}</span>
                    </div>
                  )}
                  {job.attempts && job.attempts !== 'Any' && (
                    <div className="p-3 bg-white border border-[#E2E8F0] rounded-xl">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block mb-0.5">
                        Attempt Criteria
                      </span>
                      <span className="text-xs sm:text-sm font-bold text-[#102A43]">{job.attempts}</span>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Section 5: Application Instructions (if extracted or available) */}
          {appInstructionsText && (
            <div className="bg-white border border-[#D9E2EC] rounded-2xl p-6 sm:p-7 shadow-xs space-y-4">
              <h2 className="text-lg font-bold text-[#102A43] flex items-center gap-2">
                <FileText className="w-5 h-5 text-[#102A43]" />
                <span>Application Instructions</span>
              </h2>
              <div className="text-sm text-slate-700 leading-relaxed whitespace-pre-line bg-[#F7F8FA] border border-[#E2E8F0] rounded-xl p-4">
                {appInstructionsText}
              </div>
            </div>
          )}

          {/* Section 6: Required & Preferred Skills */}
          {job.requiredSkills && job.requiredSkills.length > 0 && (
            <div className="bg-white border border-[#D9E2EC] rounded-2xl p-6 sm:p-7 shadow-xs space-y-4">
              <h2 className="text-lg font-bold text-[#102A43]">
                Required Skills & Functional Exposure
              </h2>
              <div className="flex flex-wrap gap-2">
                {job.requiredSkills.map((skill, i) => (
                  <span
                    key={i}
                    className="px-3 py-1 bg-[#F7F8FA] text-slate-800 text-xs font-semibold rounded-lg border border-[#E2E8F0]"
                  >
                    {skill}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Section 7: About the Hiring Entity */}
          <div className="bg-white border border-[#D9E2EC] rounded-2xl p-6 sm:p-7 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-[#102A43]">
                About {displayName}
              </h2>
              {company.isVerified && <VerifiedBadge size="sm" />}
            </div>
            <p className="text-sm text-slate-600 leading-relaxed">
              {company.description || `${displayName} is an established organization offering professional training and career growth opportunities.`}
            </p>
            <div className="pt-2 flex flex-wrap gap-4 text-xs text-slate-500">
              {company.registrationNumber && (
                <span><strong>Registration / CIN / FRN:</strong> {company.registrationNumber}</span>
              )}
              {company.city && (
                <span><strong>Location:</strong> {company.city}</span>
              )}
              {company.website && !company.website.includes('casetu.com') && (
                <a
                  href={company.website}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#176B87] hover:underline flex items-center gap-1 font-semibold"
                >
                  <span>Visit Official Site</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              )}
            </div>
          </div>

          {/* PART 2.D: Secondary Apply Action Area (At bottom of description) */}
          <div id="apply-options-panel" className="bg-[#F7F8FA] border-2 border-[#D9E2EC] rounded-2xl p-5 sm:p-7 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1 text-center sm:text-left">
                <h3 className="text-base font-bold text-[#102A43]">
                  Ready to submit your application?
                </h3>
                <p className="text-xs text-slate-600">
                  Deadline: <strong>{extractedDeadline || 'Active Opening'}</strong> · Role: {job.title}
                </p>
              </div>

              <div className="shrink-0 w-full sm:w-auto">
                {isExpired ? (
                  <button
                    disabled
                    className="w-full sm:w-auto px-6 py-3 bg-slate-200 text-slate-500 font-bold text-xs rounded-xl cursor-not-allowed"
                  >
                    Applications Closed
                  </button>
                ) : appMethod === 'external' ? (
                  safeExternalUrl ? (
                    <a
                      href={safeExternalUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={(e) => handleTrackedApply(e, 'external_link', isNewPipelineJob ? safeExternalUrl : '')}
                      aria-disabled={isTrackingApply}
                      className={`w-full sm:w-auto px-6 py-3 bg-[#102A43] hover:bg-[#0F2642] text-white font-bold text-xs rounded-xl shadow-xs transition-colors flex items-center justify-center gap-2 ${
                        isTrackingApply ? 'opacity-70 pointer-events-none' : ''
                      }`}
                    >
                      <ExternalLink className="w-4 h-4" />
                      <span>{isTrackingApply ? 'Recording...' : externalButtonLabel}</span>
                    </a>
                  ) : !isNewPipelineJob ? (
                    <button
                      type="button"
                      disabled
                      className="w-full sm:w-auto px-6 py-3 bg-slate-200 text-slate-500 font-bold text-xs rounded-xl cursor-not-allowed"
                    >
                      Application Link Unavailable
                    </button>
                  ) : null
                ) : appMethod === 'email' ? (
                  !isNewPipelineJob ? (
                    <button
                      type="button"
                      disabled={isTrackingApply}
                      onClick={(e) => handleTrackedApply(e, 'email_mailto')}
                      className="w-full sm:w-auto px-6 py-3 bg-[#102A43] hover:bg-[#0F2642] text-white font-bold text-xs rounded-xl shadow-xs transition-colors flex items-center justify-center gap-2 disabled:opacity-70 cursor-pointer"
                    >
                      <Mail className="w-4 h-4" />
                      <span>{isTrackingApply ? 'Recording...' : 'Apply via Email'}</span>
                    </button>
                  ) : activeMailtoHref ? (
                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                      <a
                        href={activeMailtoHref}
                        onClick={(e) => handleEmailMailtoClick(e, activeEmail)}
                        className="w-full sm:w-auto px-6 py-3 bg-[#102A43] hover:bg-[#0F2642] text-white font-bold text-xs rounded-xl shadow-xs transition-colors flex items-center justify-center gap-2 cursor-pointer"
                      >
                        <Mail className="w-4 h-4" />
                        <span>Apply via Email</span>
                      </a>
                      {gmailWebHref && (
                        <a
                          href={gmailWebHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={(e) => handleTrackedApply(e, 'email_gmail', activeEmail)}
                          className="w-full sm:w-auto px-4 py-3 bg-white border border-[#D9E2EC] hover:bg-slate-50 text-[#102A43] font-bold text-xs rounded-xl transition-colors flex items-center justify-center gap-1.5"
                        >
                          <span>Open in Gmail (Web) ↗</span>
                        </a>
                      )}
                    </div>
                  ) : (
                    <span className="inline-flex w-full sm:w-auto px-4 py-2.5 bg-amber-50 border border-amber-200 text-amber-900 font-bold text-xs rounded-xl items-center justify-center gap-1.5">
                      Recruiter Email Unavailable
                    </span>
                  )
                ) : appMethod === 'multiple' ? (
                  <span className="inline-flex w-full sm:w-auto px-4 py-2.5 bg-white border border-[#D9E2EC] text-[#102A43] font-bold text-xs rounded-xl items-center justify-center gap-1.5">
                    <Layers className="w-3.5 h-3.5 text-[#176B87]" />
                    <span>Choose Application Method Below ({appState.options.length})</span>
                  </span>
                ) : appMethod === 'unavailable' ? (
                  <span className="inline-flex w-full sm:w-auto px-4 py-2.5 bg-amber-50 border border-amber-200 text-amber-900 font-bold text-xs rounded-xl items-center justify-center gap-1.5">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>Flagged for Direct Link Verification</span>
                  </span>
                ) : alreadyApplied ? (
                  <span className="w-full sm:w-auto px-5 py-3 bg-emerald-50 text-emerald-800 border border-emerald-200 font-bold text-xs rounded-xl flex items-center justify-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    <span>Application Submitted ✓</span>
                  </span>
                ) : (
                  <button
                    onClick={handleOpenInternalApply}
                    className="w-full sm:w-auto px-6 py-3 bg-[#102A43] hover:bg-[#0F2642] text-white font-bold text-xs rounded-xl shadow-xs transition-colors flex items-center justify-center gap-2"
                  >
                    <Send className="w-4 h-4" />
                    <span>Apply on CA Dwar</span>
                  </button>
                )}
              </div>
            </div>

            {!isExpired && isNewPipelineJob && appMethod === 'email' && activeEmail && (
              <div className="bg-white border border-[#D9E2EC] rounded-xl p-3.5 space-y-2.5 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-slate-700">Direct Application Email:</span>
                  <button
                    type="button"
                    onClick={(e) => handleCopyEmail(e, activeEmail)}
                    className="text-[#176B87] hover:underline font-bold flex items-center gap-1 cursor-pointer"
                  >
                    {copiedEmail ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                    <span>{copiedEmail ? 'Copied!' : 'Copy Email'}</span>
                  </button>
                </div>
                <div className="font-bold text-[#102A43] break-all select-all bg-[#F7F8FA] p-2 rounded-lg border border-[#E2E8F0]">
                  {activeEmail}
                </div>
                <a
                  href={gmailWebHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={(e) => handleTrackedApply(e, 'email_gmail', activeEmail)}
                  className="w-full py-2 bg-[#F7F8FA] hover:bg-slate-100 border border-[#D9E2EC] text-slate-800 font-bold text-xs rounded-lg flex items-center justify-center gap-2"
                >
                  <Mail className="w-3.5 h-3.5 text-red-500" />
                  <span>Open in Gmail (Web) ↗</span>
                </a>
              </div>
            )}

            {!isExpired && appMethod === 'multiple' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-[#E2E8F0]">
                {appState.options.map((opt, idx) =>
                  opt.type === 'email' ? (
                    <div
                      key={`${opt.type}-${idx}`}
                      className="bg-white border border-[#D9E2EC] rounded-xl p-3.5 space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-[#176B87]">
                          {opt.label || 'Email Application'}
                        </span>
                        <button
                          type="button"
                          onClick={(e) => handleCopyEmail(e, opt.value)}
                          className="text-[11px] font-semibold text-[#176B87] hover:underline flex items-center gap-1 cursor-pointer"
                        >
                          <Copy className="w-3 h-3" />
                          <span>Copy</span>
                        </button>
                      </div>
                      <p className="text-xs font-bold text-[#102A43] break-all">{opt.value}</p>
                      <div className="flex gap-2">
                        {buildEmailLinks(opt.value).mailtoHref ? (
                          <a
                            href={buildEmailLinks(opt.value).mailtoHref}
                            onClick={(e) => handleEmailMailtoClick(e, opt.value)}
                            className="flex-1 py-2 px-3 bg-[#102A43] hover:bg-[#0F2642] text-white font-bold text-xs rounded-lg flex items-center justify-center gap-1.5 cursor-pointer"
                          >
                            <Mail className="w-3.5 h-3.5" />
                            <span>Email App</span>
                          </a>
                        ) : null}
                        <a
                          href={buildEmailLinks(opt.value).gmailWebHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={(e) => handleTrackedApply(e, 'email_gmail', opt.value)}
                          className="py-2 px-3 bg-white border border-[#D9E2EC] hover:bg-slate-50 text-slate-800 font-bold text-xs rounded-lg flex items-center justify-center gap-1"
                        >
                          <span>Gmail ↗</span>
                        </a>
                      </div>
                    </div>
                  ) : (
                    <div
                      key={`${opt.type}-${idx}`}
                      className="bg-white border border-[#D9E2EC] rounded-xl p-3.5 flex flex-col justify-between gap-2"
                    >
                      <div className="space-y-0.5">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-[#176B87]">
                          {opt.type === 'google_form'
                            ? 'Direct Application Form'
                            : opt.type === 'ats_portal'
                            ? 'Employer ATS Portal'
                            : 'Official Employer Website'}
                        </span>
                        <p className="text-[11px] text-slate-500 break-all line-clamp-1">{opt.value}</p>
                      </div>
                      <a
                        href={opt.value}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(e) => handleTrackedApply(e, 'external_link', opt.value)}
                        className="w-full py-2 px-3 bg-[#102A43] hover:bg-[#0F2642] text-white font-bold text-xs rounded-lg flex items-center justify-center gap-1.5"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        <span>{opt.label || 'Open Application Link ↗'}</span>
                      </a>
                    </div>
                  )
                )}
              </div>
            )}

            {!isExpired && appMethod === 'unavailable' && (
              <div className="p-3.5 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-900 leading-relaxed">
                <strong>Direct Application Details Unavailable:</strong> {appState.unavailableReason} Third-party aggregator or LinkedIn posts are not used for Apply Now redirects.
              </div>
            )}
          </div>
        </div>

        {/* Right Column: PART 2.D - Desktop Application Sticky Box */}
        <div className="hidden lg:block sticky top-24 space-y-4">
          <div className="bg-white border border-[#D9E2EC] rounded-2xl p-6 shadow-xs space-y-6">
            <div className="space-y-1">
              <span className="text-xs text-slate-500 font-medium">Offered Stipend / CTC</span>
              <div className="text-2xl font-black text-[#102A43]">
                {formatStipend(job)}
              </div>
              <p className="text-xs text-slate-400">
                Posted {job.postedTime || 'recently'} · {job.applicantCount || 0} apply clicks / applicants so far
              </p>
            </div>

            {applyTrackError && (
              <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-800 space-y-2">
                <p className="font-semibold flex items-center gap-1.5">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{applyTrackError}</span>
                </p>
                <button
                  type="button"
                  disabled={isTrackingApply}
                  onClick={(e) =>
                    handleTrackedApply(
                      e,
                      pendingClickRef.current.channel ||
                        (appMethod === 'email' ? 'email_mailto' : 'external_link'),
                      pendingClickRef.current.destination || ''
                    )
                  }
                  className="w-full py-2 bg-rose-700 hover:bg-rose-800 text-white font-bold text-xs rounded-lg cursor-pointer disabled:opacity-60"
                >
                  {isTrackingApply ? 'Retrying...' : 'Retry & Open Application'}
                </button>
              </div>
            )}

            {popupFallbackUrl && (
              <div className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-900 space-y-2">
                <p className="font-semibold">
                  Apply action recorded! If the new tab was blocked by your browser, continue below:
                </p>
                <a
                  href={popupFallbackUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 font-bold text-[#102A43] underline"
                >
                  <span>Open Employer Application Portal ↗</span>
                </a>
              </div>
            )}

            {/* Expired State */}
            {isExpired ? (
              <div className="p-4 bg-rose-50 border border-rose-200 rounded-xl text-center space-y-1">
                <AlertCircle className="w-5 h-5 text-rose-600 mx-auto" />
                <p className="text-xs font-bold text-rose-800">Applications Closed</p>
                <p className="text-[11px] text-rose-600">This vacancy is no longer accepting new applicants.</p>
              </div>
            ) : appMethod === 'multiple' ? (
              /* Case D: Multiple Verified Direct Application Methods */
              <div className="space-y-3">
                <p className="text-xs font-bold text-[#102A43]">
                  Select your preferred direct application channel:
                </p>
                {appState.options.map((opt, idx) =>
                  opt.type === 'email' ? (
                    <div
                      key={`desk-${opt.type}-${idx}`}
                      className="p-3 bg-[#F7F8FA] border border-[#D9E2EC] rounded-xl space-y-2"
                    >
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="font-bold text-[#176B87]">{opt.label || 'Recruiter Email'}</span>
                        <button
                          type="button"
                          onClick={(e) => handleCopyEmail(e, opt.value)}
                          className="text-[#176B87] hover:underline font-bold flex items-center gap-1 cursor-pointer"
                        >
                          <Copy className="w-3 h-3" />
                          <span>Copy</span>
                        </button>
                      </div>
                      <p className="text-xs font-bold text-[#102A43] break-all bg-white px-2.5 py-1.5 rounded-lg border border-[#E2E8F0]">
                        {opt.value}
                      </p>
                      <div className="flex gap-2">
                        {buildEmailLinks(opt.value).mailtoHref ? (
                          <a
                            href={buildEmailLinks(opt.value).mailtoHref}
                            onClick={(e) => handleEmailMailtoClick(e, opt.value)}
                            className="flex-1 py-2.5 bg-[#102A43] hover:bg-[#0F2642] text-white font-bold text-xs rounded-xl flex items-center justify-center gap-1.5 cursor-pointer"
                          >
                            <Mail className="w-3.5 h-3.5" />
                            <span>Apply via Email</span>
                          </a>
                        ) : null}
                        <a
                          href={buildEmailLinks(opt.value).gmailWebHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={(e) => handleTrackedApply(e, 'email_gmail', opt.value)}
                          className="px-3 py-2.5 bg-white border border-[#D9E2EC] hover:bg-slate-50 text-slate-800 font-bold text-xs rounded-xl flex items-center justify-center"
                        >
                          Gmail ↗
                        </a>
                      </div>
                    </div>
                  ) : (
                    <a
                      key={`desk-${opt.type}-${idx}`}
                      href={opt.value}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={(e) => handleTrackedApply(e, 'external_link', opt.value)}
                      aria-disabled={isTrackingApply}
                      className={`w-full py-3 px-4 bg-[#102A43] hover:bg-[#0F2642] text-white font-bold text-xs rounded-xl shadow-xs transition-colors flex items-center justify-between gap-2 ${
                        isTrackingApply ? 'opacity-70 pointer-events-none' : ''
                      }`}
                    >
                      <span className="truncate">{opt.label || 'Open Employer Link'}</span>
                      <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                    </a>
                  )
                )}
              </div>
            ) : appMethod === 'external' ? (
              /* Legacy: External Link; New Cases B & C: Direct Google Form, Official Career Page, or ATS Portal */
              <div className="space-y-3">
                {safeExternalUrl ? (
                  <a
                    href={safeExternalUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={(e) => handleTrackedApply(e, 'external_link', isNewPipelineJob ? safeExternalUrl : '')}
                    aria-disabled={isTrackingApply}
                    className={`w-full py-3.5 bg-[#102A43] hover:bg-[#0F2642] text-white font-bold text-sm rounded-xl shadow-xs transition-colors flex items-center justify-center gap-2 ${
                      isTrackingApply ? 'opacity-70 pointer-events-none' : ''
                    }`}
                  >
                    <ExternalLink className="w-4 h-4" />
                    <span>
                      {isTrackingApply
                        ? isNewPipelineJob
                          ? 'Recording & Opening...'
                          : 'Recording & Redirecting...'
                        : externalButtonLabel}
                    </span>
                  </a>
                ) : !isNewPipelineJob ? (
                  <div className="p-3 bg-amber-50 border border-amber-200 text-amber-800 rounded-xl text-xs flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>Application link is not configured for this vacancy.</span>
                  </div>
                ) : null}
                <p className="text-[11px] text-slate-500 text-center leading-relaxed">
                  {destinationHint || 'Redirects directly to the verified employer application destination.'}
                </p>
              </div>
            ) : appMethod === 'email' ? (
              /* Legacy exact pre-Dec 21 behavior vs New Case A Email */
              <div className="space-y-3">
                {!isNewPipelineJob ? (
                  <button
                    type="button"
                    disabled={isTrackingApply}
                    onClick={(e) => handleTrackedApply(e, 'email_mailto')}
                    className="w-full py-3.5 bg-[#102A43] hover:bg-[#0F2642] text-white font-bold text-sm rounded-xl shadow-xs transition-colors flex items-center justify-center gap-2 disabled:opacity-70 cursor-pointer"
                  >
                    <Mail className="w-4 h-4" />
                    <span>{isTrackingApply ? 'Recording...' : 'Apply via Email'}</span>
                  </button>
                ) : activeMailtoHref ? (
                  <a
                    href={activeMailtoHref}
                    onClick={(e) => handleEmailMailtoClick(e, activeEmail)}
                    className="w-full py-3.5 bg-[#102A43] hover:bg-[#0F2642] text-white font-bold text-sm rounded-xl shadow-xs transition-colors flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Mail className="w-4 h-4" />
                    <span>Apply via Email</span>
                  </a>
                ) : (
                  <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-900 font-semibold">
                    Recruiter email address is invalid or unavailable.
                  </div>
                )}

                {/* Feedback indicator when clicked */}
                {emailInitiated && (
                  <div className="p-3 bg-[#F0F7FF] border border-[#D9E2EC] rounded-xl text-xs text-[#102A43] space-y-1.5 animate-in fade-in">
                    <p className="font-bold flex items-center gap-1.5">
                      <Mail className="w-3.5 h-3.5 text-[#176B87]" />
                      <span>Opening email draft in your default client...</span>
                    </p>
                    <p className="text-[11px] text-slate-600 leading-relaxed">
                      {isNewPipelineJob ? (
                        <>
                          If your mail app didn&apos;t launch automatically,{' '}
                          <a href={activeMailtoHref} className="font-bold text-[#176B87] underline">
                            click here to open mail app again
                          </a>
                          , use Gmail Web below, or copy the recruiter&apos;s address.
                        </>
                      ) : (
                        <>
                          If your mail app didn&apos;t launch automatically, use the direct Gmail button below or copy the recruiter&apos;s address.
                        </>
                      )}
                    </p>
                  </div>
                )}

                {/* Direct Webmail (Gmail) Fallback Button */}
                <a
                  href={gmailWebHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={(e) => handleTrackedApply(e, 'email_gmail', isNewPipelineJob ? activeEmail : '')}
                  aria-disabled={isTrackingApply}
                  className={`w-full py-2.5 bg-white border border-[#D9E2EC] hover:bg-slate-50 text-slate-800 font-bold text-xs rounded-xl transition-colors flex items-center justify-center gap-2 shadow-2xs ${
                    isTrackingApply ? 'opacity-70 pointer-events-none' : ''
                  }`}
                >
                  <Mail className="w-3.5 h-3.5 text-red-500" />
                  <span>Open in Gmail (Web) ↗</span>
                </a>

                {/* Application Email Panel with Copy Email Action */}
                <div className="p-3.5 bg-[#F7F8FA] border border-[#E2E8F0] rounded-xl space-y-2 text-xs">
                  <div className="flex items-center justify-between text-slate-500">
                    <span className="font-semibold text-slate-700">Application Email:</span>
                    <button
                      type="button"
                      onClick={(e) => handleCopyEmail(e, activeEmail)}
                      className="text-[#176B87] hover:underline font-bold flex items-center gap-1 cursor-pointer"
                    >
                      {copiedEmail ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                      <span>{copiedEmail ? 'Copied!' : 'Copy Email'}</span>
                    </button>
                  </div>
                  <div className="font-bold text-[#102A43] text-xs break-all select-all bg-white p-2 rounded-lg border border-[#E2E8F0]">
                    {activeEmail}
                  </div>
                  <div className="p-2 bg-amber-50 border border-amber-200 rounded-lg text-[11px] text-amber-900 leading-relaxed font-medium">
                    Note: Opening an email draft does not submit your inquiry until you send the email from your mail client.
                  </div>
                </div>
              </div>
            ) : appMethod === 'unavailable' ? (
              /* Case E: Direct Application Details Unavailable (Third-party / Verification Needed) */
              <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl space-y-2 text-xs text-amber-950">
                <div className="flex items-center gap-2 font-bold text-amber-900">
                  <AlertCircle className="w-4 h-4 text-amber-700 shrink-0" />
                  <span>Direct Application Details Unavailable</span>
                </div>
                <p className="text-[11px] text-amber-900 leading-relaxed">
                  {appState.unavailableReason}
                </p>
                <div className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-white border border-amber-300 rounded-lg text-[11px] font-semibold text-amber-800">
                  <span>Flagged for Admin Verification</span>
                </div>
              </div>
            ) : (
              /* Genuine Internal Employer Portal Application Only */
              <div className="space-y-2">
                {alreadyApplied ? (
                  <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl text-center space-y-1">
                    <CheckCircle2 className="w-6 h-6 text-emerald-600 mx-auto" />
                    <p className="text-sm font-bold text-emerald-800">Application Recorded ✓</p>
                    <p className="text-xs text-emerald-700">
                      Saved in CA Dwar database. Track status in your student dashboard.
                    </p>
                  </div>
                ) : (
                  <>
                    <button
                      onClick={handleOpenInternalApply}
                      className="w-full py-3.5 bg-[#102A43] hover:bg-[#0F2642] text-white font-bold text-sm rounded-xl shadow-xs transition-colors flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <Send className="w-4 h-4" />
                      <span>Apply on CA Dwar</span>
                    </button>
                    <p className="text-[11px] text-slate-400 text-center">
                      Direct submission to the employer's CA Dwar portal.
                    </p>
                  </>
                )}
              </div>
            )}

            <button
              onClick={() => toggleSaveJob(job.id || job._id)}
              className="w-full py-2.5 border border-[#D9E2EC] text-[#102A43] text-xs font-semibold rounded-xl hover:bg-slate-50 transition-colors flex items-center justify-center gap-1.5"
            >
              <Bookmark className={`w-3.5 h-3.5 ${isSaved ? 'fill-[#102A43] text-[#102A43]' : ''}`} />
              <span>{isSaved ? 'Saved in Bookmarks' : 'Save for Later'}</span>
            </button>

            <div className="pt-4 border-t border-slate-100 space-y-3 text-xs text-slate-500">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>Verified ICAI Firm & Company Listing</span>
              </div>
              <div className="flex items-center gap-2">
                <GraduationCap className="w-4 h-4 text-[#102A43] shrink-0" />
                <span>Strict anti-duplicate application screening</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* PART 2.D: Mobile Responsive Bottom Action Bar */}
      {(applyTrackError || popupFallbackUrl) && (
        <div className="fixed bottom-16 left-3 right-3 z-40 lg:hidden">
          {applyTrackError && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl shadow-lg text-xs text-rose-800 flex items-center justify-between gap-2">
              <span className="font-semibold line-clamp-2">{applyTrackError}</span>
              <button
                type="button"
                disabled={isTrackingApply}
                onClick={(e) =>
                  handleTrackedApply(
                    e,
                    pendingClickRef.current.channel ||
                      (appMethod === 'email' ? 'email_mailto' : 'external_link'),
                    pendingClickRef.current.destination || ''
                  )
                }
                className="px-3 py-1.5 bg-rose-700 text-white font-bold rounded-lg shrink-0"
              >
                {isTrackingApply ? '...' : 'Retry'}
              </button>
            </div>
          )}
          {popupFallbackUrl && (
            <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl shadow-lg text-xs text-emerald-900 flex items-center justify-between gap-2">
              <span className="font-semibold">Recorded! Open portal:</span>
              <a
                href={popupFallbackUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3 py-1.5 bg-[#102A43] text-white font-bold rounded-lg shrink-0"
              >
                Continue ↗
              </a>
            </div>
          )}
        </div>
      )}
      <div className="fixed bottom-0 left-0 right-0 z-40 bg-white border-t border-[#D9E2EC] p-3 px-4 flex items-center justify-between gap-3 lg:hidden shadow-lg">
        <div className="flex flex-col">
          <span className="text-xs font-black text-[#102A43]">{formatStipend(job)}</span>
          <span className="text-[10px] text-slate-500 truncate max-w-[130px]">{displayName}</span>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => toggleSaveJob(job.id || job._id)}
            className="p-2.5 border border-[#D9E2EC] rounded-xl text-slate-600"
          >
            <Bookmark className={`w-4 h-4 ${isSaved ? 'fill-[#102A43] text-[#102A43]' : ''}`} />
          </button>

          {isExpired ? (
            <span className="px-4 py-2.5 bg-slate-100 text-slate-500 text-xs font-bold rounded-xl">
              Closed
            </span>
          ) : appMethod === 'multiple' ? (
            <a
              href="#apply-options-panel"
              className="px-4 py-2.5 bg-[#102A43] text-white text-xs font-bold rounded-xl shadow-xs flex items-center gap-1.5"
            >
              <Layers className="w-3.5 h-3.5" />
              <span>Choose Option ({appState.options.length})</span>
            </a>
          ) : appMethod === 'external' ? (
            safeExternalUrl ? (
              <a
                href={safeExternalUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => handleTrackedApply(e, 'external_link', isNewPipelineJob ? safeExternalUrl : '')}
                aria-disabled={isTrackingApply}
                className={`px-5 py-2.5 bg-[#102A43] text-white text-xs font-bold rounded-xl shadow-xs flex items-center gap-1.5 ${
                  isTrackingApply ? 'opacity-70 pointer-events-none' : ''
                }`}
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>{isTrackingApply ? 'Recording...' : mobileExternalButtonLabel}</span>
              </a>
            ) : !isNewPipelineJob ? (
              <span className="px-4 py-2 bg-slate-100 text-slate-500 text-xs font-bold rounded-xl">
                Unavailable
              </span>
            ) : null
          ) : appMethod === 'email' ? (
            !isNewPipelineJob ? (
              <button
                type="button"
                disabled={isTrackingApply}
                onClick={(e) => handleTrackedApply(e, 'email_mailto')}
                className="px-5 py-2.5 bg-[#102A43] text-white text-xs font-bold rounded-xl shadow-xs flex items-center gap-1.5 disabled:opacity-70 cursor-pointer"
              >
                <Mail className="w-3.5 h-3.5" />
                <span>{isTrackingApply ? 'Recording...' : 'Apply via Email'}</span>
              </button>
            ) : activeMailtoHref ? (
              <div className="flex items-center gap-1.5 shrink-0">
                <a
                  href={activeMailtoHref}
                  onClick={(e) => handleEmailMailtoClick(e, activeEmail)}
                  className="px-4 py-2.5 bg-[#102A43] text-white text-xs font-bold rounded-xl shadow-xs flex items-center gap-1.5 whitespace-nowrap"
                >
                  <Mail className="w-3.5 h-3.5" />
                  <span>Apply via Email</span>
                </a>
                {gmailWebHref && (
                  <a
                    href={gmailWebHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={(e) => handleTrackedApply(e, 'email_gmail', activeEmail)}
                    className="px-2.5 py-2.5 bg-white border border-[#D9E2EC] text-[#102A43] text-xs font-bold rounded-xl whitespace-nowrap"
                  >
                    Gmail ↗
                  </a>
                )}
              </div>
            ) : (
              <span className="px-3.5 py-2 bg-amber-50 border border-amber-300 text-amber-900 text-[11px] font-bold rounded-xl">
                Email Unavailable
              </span>
            )
          ) : appMethod === 'unavailable' ? (
            <a
              href="#apply-options-panel"
              className="px-3.5 py-2 bg-amber-50 border border-amber-300 text-amber-900 text-[11px] font-bold rounded-xl"
            >
              Verification Needed
            </a>
          ) : alreadyApplied ? (
            <span className="px-4 py-2.5 bg-emerald-50 text-emerald-800 text-xs font-bold rounded-xl border border-emerald-200">
              Applied ✓
            </span>
          ) : (
            <button
              onClick={handleOpenInternalApply}
              className="px-5 py-2.5 bg-[#102A43] text-white text-xs font-bold rounded-xl shadow-xs"
            >
              Apply on CA Dwar
            </button>
          )}
        </div>
      </div>

      {/* Email Application Confirmation & Visible Fallback Modal (triggers when Apply via Email is clicked) */}
      {emailFallbackInfo && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Email Application Options"
        >
          <div
            className="fixed inset-0 bg-slate-900/55 backdrop-blur-xs"
            onClick={() => setEmailFallbackInfo(null)}
          />
          <div className="relative bg-white border border-[#D9E2EC] rounded-2xl max-w-lg w-full p-6 shadow-2xl z-10 space-y-4">
            <button
              type="button"
              onClick={() => setEmailFallbackInfo(null)}
              aria-label="Close email dialog"
              className="absolute top-4 right-4 p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-start gap-3 pr-6">
              <div className="w-10 h-10 rounded-xl bg-[#EEF4F8] text-[#176B87] flex items-center justify-center shrink-0">
                <Mail className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <h3 className="text-base font-extrabold text-[#102A43]">
                  Send Your Application via Email
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  We triggered your device&apos;s default email client for <strong>{emailFallbackInfo.emailAddr}</strong>. If your browser has no email app configured, compose immediately with Gmail Web or copy the details below.
                </p>
              </div>
            </div>

            <div className="bg-[#F7F8FA] border border-[#D9E2EC] rounded-xl p-3.5 space-y-2 text-xs">
              <div>
                <span className="font-bold uppercase tracking-wider text-[10px] text-slate-500 block">
                  Recruiter Email (To)
                </span>
                <span className="font-bold text-[#102A43] break-all">{emailFallbackInfo.emailAddr}</span>
              </div>
              <div>
                <span className="font-bold uppercase tracking-wider text-[10px] text-slate-500 block">
                  Pre-filled Subject
                </span>
                <span className="font-medium text-slate-700 break-words">{emailFallbackInfo.rawSubject}</span>
              </div>
            </div>

            <div className="space-y-2.5">
              <a
                href={emailFallbackInfo.gmailWebHref}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full py-3 px-4 bg-[#102A43] hover:bg-[#176B87] text-white font-bold text-xs rounded-xl transition-colors flex items-center justify-center gap-2"
              >
                <ExternalLink className="w-4 h-4" />
                <span>Open &amp; Send in Gmail (Web) ↗</span>
              </a>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <a
                  href={emailFallbackInfo.mailtoHref}
                  className="py-2.5 px-3 bg-white border border-[#D9E2EC] hover:bg-slate-50 text-[#102A43] font-bold text-xs rounded-xl flex items-center justify-center gap-1.5"
                >
                  <Mail className="w-3.5 h-3.5 text-[#176B87]" />
                  <span>Open Email App Again</span>
                </a>

                <button
                  type="button"
                  onClick={(e) => handleCopyEmail(e, emailFallbackInfo.emailAddr)}
                  className="py-2.5 px-3 bg-white border border-[#D9E2EC] hover:bg-slate-50 text-[#102A43] font-bold text-xs rounded-xl flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  {copiedEmail ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5 text-[#176B87]" />}
                  <span>{copiedEmail ? 'Email Copied ✓' : 'Copy Email Address'}</span>
                </button>
              </div>

              <button
                type="button"
                onClick={() => {
                  const fullDraft = `To: ${emailFallbackInfo.emailAddr}\nSubject: ${emailFallbackInfo.rawSubject}\n\n${emailFallbackInfo.rawBody}`;
                  if (navigator.clipboard) {
                    navigator.clipboard.writeText(fullDraft);
                    setCopiedEmailBody(true);
                    setTimeout(() => setCopiedEmailBody(false), 2500);
                  }
                }}
                className="w-full py-2 text-[11px] font-semibold text-[#176B87] hover:underline cursor-pointer"
              >
                {copiedEmailBody ? 'Copied full subject & draft message ✓' : 'Copy full subject & application message'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Internal Application Modal */}
      <ApplicationModal
        job={job}
        isOpen={isApplyModalOpen}
        onClose={() => setIsApplyModalOpen(false)}
      />
    </div>
  );
}
