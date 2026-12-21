import mongoose from 'mongoose';
import { ApplyClick } from '../models/ApplyClick.js';
import { Job } from '../models/Job.js';

const BLOCKED_AGGREGATOR_DOMAINS = [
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

const BLOCKED_SHORTENER_DOMAINS = [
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

const SUPPORTED_ATS_DOMAINS = [
  'myworkdayjobs.com',
  'workday.com',
  'greenhouse.io',
  'lever.co',
  'smartrecruiters.com',
  'darwinbox.in',
  'darwinbox.com',
  'keka.com',
  'talentlyft.com',
  'recruitee.com',
  'bamboohr.com',
  'jobvite.com',
  'taleo.net',
  'successfactors.com',
  'successfactors.eu',
  'oraclecloud.com',
  'icims.com',
  'ashbyhq.com',
  'zohorecruit.com',
  'zohorecruit.in',
];

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function isHostMatchingDomain(hostname, domain) {
  return hostname === domain || hostname.endsWith('.' + domain);
}

function classifyStoredDestination(job, requestedActionChannel = 'external_link') {
  const rawExternal = String(
    job.applicationLink ||
      job.applicationUrl ||
      (job.applicationMethod === 'external' ? job.sourceUrl : '') ||
      ''
  ).trim();

  if (rawExternal) {
    const withProtocol =
      rawExternal.startsWith('http://') || rawExternal.startsWith('https://')
        ? rawExternal
        : `https://${rawExternal}`;

    let parsed = null;
    try {
      parsed = new URL(withProtocol);
    } catch {
      return { error: 'Stored application link is not a valid URL.' };
    }

    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return { error: 'Unsupported application URL protocol.' };
    }

    const hostname = parsed.hostname.toLowerCase().replace(/^www\./, '');
    const pathname = (parsed.pathname || '').toLowerCase();

    if (
      BLOCKED_AGGREGATOR_DOMAINS.some((d) => isHostMatchingDomain(hostname, d)) ||
      BLOCKED_SHORTENER_DOMAINS.some((d) => isHostMatchingDomain(hostname, d))
    ) {
      return { error: 'Stored application URL points to a blocked aggregator or shortener domain.' };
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
      actionChannel: 'external_link',
      destinationType,
      redirectUrl: parsed.href,
    };
  }

  const recruiterEmail = String(job.recruiterEmail || '').trim();
  if (recruiterEmail && EMAIL_REGEX.test(recruiterEmail)) {
    const useGmail = requestedActionChannel === 'email_gmail';
    return {
      actionChannel: useGmail ? 'email_gmail' : 'email_mailto',
      destinationType: useGmail ? 'gmail_web' : 'recruiter_email',
      redirectUrl: useGmail
        ? `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(recruiterEmail)}`
        : `mailto:${recruiterEmail}`,
    };
  }

  if (job.applicationMethod === 'internal' || !job.applicationMethod) {
    return {
      error: 'Internal applications should be submitted directly through the CA Dwar application form.',
      isInternal: true,
    };
  }

  return { error: 'No valid application destination is configured for this vacancy.' };
}

function buildSafeClickResponse(clickDoc, job) {
  return {
    id: clickDoc._id,
    jobId: clickDoc.jobId,
    companyId: clickDoc.companyId,
    studentId: clickDoc.studentId,
    userRole: clickDoc.userRole,
    actionChannel: clickDoc.actionChannel,
    destinationType: clickDoc.destinationType,
    destinationUrl: clickDoc.destinationUrl,
    jobTitleSnapshot: clickDoc.jobTitleSnapshot || job?.title || '',
    companyNameSnapshot: clickDoc.companyNameSnapshot || job?.companyName || '',
    categorySnapshot: clickDoc.categorySnapshot || job?.category || '',
    clickedAt: clickDoc.clickedAt || clickDoc.createdAt,
  };
}

// @desc    Record an Apply Now click atomically and return validated destination URL
// @route   POST /api/jobs/:id/apply-click
// @access  Public / Optional Auth (records studentId if authenticated, null for guest)
export async function trackApplyClick(req, res, next) {
  try {
    const { id: jobId } = req.params;
    const rawKey = String(req.body?.idempotencyKey || '').trim();
    const requestedChannel = String(req.body?.actionChannel || 'external_link').trim();

    if (!mongoose.Types.ObjectId.isValid(jobId)) {
      return res.status(400).json({ success: false, message: 'Invalid vacancy ID.' });
    }

    if (!rawKey || rawKey.length < 8 || rawKey.length > 128) {
      return res.status(400).json({
        success: false,
        message: 'A valid click idempotencyKey is required.',
      });
    }

    const job = await Job.findById(jobId).populate('companyId', 'name');
    if (!job) {
      return res.status(404).json({ success: false, message: 'Job vacancy not found.' });
    }

    if (job.status !== 'Published') {
      return res.status(400).json({
        success: false,
        message: 'This vacancy is no longer accepting applications.',
      });
    }

    if (job.expiresAt && new Date(job.expiresAt) <= new Date()) {
      return res.status(400).json({
        success: false,
        message: 'This vacancy has expired.',
      });
    }

    const resolvedDest = classifyStoredDestination(job, requestedChannel);
    if (resolvedDest.error) {
      return res.status(400).json({
        success: false,
        message: resolvedDest.error,
      });
    }

    // Check existing click first for idempotency
    const existing = await ApplyClick.findOne({ idempotencyKey: rawKey });
    if (existing) {
      if (String(existing.jobId) !== String(job._id)) {
        return res.status(409).json({
          success: false,
          message: 'Idempotency key conflict with a different vacancy.',
        });
      }
      return res.status(200).json({
        success: true,
        idempotent: true,
        redirectUrl: resolvedDest.redirectUrl,
        applicantCount: job.applicantCount || 0,
        click: buildSafeClickResponse(existing, job),
      });
    }

    const companyObjId = job.companyId?._id || job.companyId || null;
    const companyNameSnapshot =
      job.companyName || job.companyId?.name || 'Hiring Firm';

    let createdClick = null;
    try {
      createdClick = await ApplyClick.create({
        jobId: job._id,
        companyId: companyObjId,
        studentId: req.user ? req.user._id : null,
        userRole: req.user ? req.user.role : 'guest',
        idempotencyKey: rawKey,
        actionChannel: resolvedDest.actionChannel,
        destinationType: resolvedDest.destinationType,
        destinationUrl: resolvedDest.redirectUrl,
        jobTitleSnapshot: job.title,
        companyNameSnapshot,
        categorySnapshot: job.category,
        clickedAt: new Date(),
      });
    } catch (createErr) {
      if (createErr.code === 11000) {
        // Concurrent double-click race lost to the first click with identical idempotencyKey
        const dup = await ApplyClick.findOne({ idempotencyKey: rawKey });
        return res.status(200).json({
          success: true,
          idempotent: true,
          redirectUrl: resolvedDest.redirectUrl,
          applicantCount: job.applicantCount || 0,
          click: dup ? buildSafeClickResponse(dup, job) : null,
        });
      }
      throw createErr;
    }

    const updatedJob = await Job.findOneAndUpdate(
      { _id: job._id, status: 'Published' },
      { $inc: { applicantCount: 1 } },
      { new: true }
    ).select('applicantCount');

    if (!updatedJob) {
      // Compensating rollback so failed count update never leaves an orphaned click for that key
      await ApplyClick.deleteOne({ _id: createdClick._id });
      return res.status(409).json({
        success: false,
        message: 'Vacancy status changed before click could be counted.',
      });
    }

    return res.status(201).json({
      success: true,
      idempotent: false,
      redirectUrl: resolvedDest.redirectUrl,
      applicantCount: updatedJob.applicantCount || 0,
      click: buildSafeClickResponse(createdClick, job),
    });
  } catch (error) {
    next(error);
  }
}

// @desc    Get authenticated student's own tracked Apply Now clicks
// @route   GET /api/applications/my-clicks
// @access  Private (Student)
export async function getMyApplyClicks(req, res, next) {
  try {
    const clicks = await ApplyClick.find({ studentId: req.user._id })
      .populate('jobId', 'title companyName companyId city workMode category categoryName status applicantCount')
      .sort({ clickedAt: -1 })
      .limit(200);

    return res.json({
      success: true,
      count: clicks.length,
      clicks,
    });
  } catch (error) {
    next(error);
  }
}

// @desc    Get tracked Apply Now click events for Admin analytics & audit
// @route   GET /api/admin/apply-clicks
// @access  Private (Admin)
export async function getAdminApplyClicks(req, res, next) {
  try {
    const limit = Math.min(200, Math.max(1, parseInt(req.query.limit || '100', 10) || 100));
    const filter = {};
    if (req.query.jobId && mongoose.Types.ObjectId.isValid(req.query.jobId)) {
      filter.jobId = req.query.jobId;
    }
    if (req.query.destinationType) {
      filter.destinationType = String(req.query.destinationType);
    }

    const [clicks, totalClicks, authenticatedClicks, guestClicks, byDestinationType] =
      await Promise.all([
        ApplyClick.find(filter)
          .populate('studentId', 'name email role')
          .populate('jobId', 'title companyName category city status applicantCount')
          .populate('companyId', 'name isVerified')
          .sort({ clickedAt: -1 })
          .limit(limit)
          .lean(),
        ApplyClick.countDocuments({}),
        ApplyClick.countDocuments({ studentId: { $ne: null } }),
        ApplyClick.countDocuments({ studentId: null }),
        ApplyClick.aggregate([
          { $group: { _id: '$destinationType', count: { $sum: 1 } } },
        ]),
      ]);

    const destinationBreakdown = {};
    for (const row of byDestinationType) {
      if (row._id) destinationBreakdown[row._id] = row.count;
    }

    return res.json({
      success: true,
      summary: {
        totalClicks,
        authenticatedClicks,
        guestClicks,
        destinationBreakdown,
      },
      count: clicks.length,
      clicks,
    });
  } catch (error) {
    next(error);
  }
}
