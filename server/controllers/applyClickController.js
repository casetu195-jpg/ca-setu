import mongoose from 'mongoose';
import { ApplyClick } from '../models/ApplyClick.js';
import { Job } from '../models/Job.js';
import {
  EMAIL_REGEX,
  evaluateApplicationDestination,
  evaluateLegacyApplicationDestination,
  isNewApplicationSystemJob,
  resolveJobApplicationState,
  sanitizeEmail,
} from '../utils/applicationDestination.js';

/**
 * Exact pre-Dec 21 (b461450) click destination resolution for historical vacancies
 * created before 28 Dec 2026 00:00 IST.
 */
function classifyLegacyStoredDestination(job, requestedActionChannel = 'external_link') {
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

    try {
      const parsed = new URL(withProtocol);
      if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
        return { error: 'Unsupported application URL protocol.' };
      }
    } catch {
      return { error: 'Stored application link is not a valid URL.' };
    }

    const legacyEval = evaluateLegacyApplicationDestination(rawExternal);
    if (!legacyEval.isAllowed || !legacyEval.isSupported) {
      return { error: legacyEval.reason };
    }

    return {
      actionChannel: 'external_link',
      destinationType: legacyEval.destinationType,
      redirectUrl: legacyEval.fullUrl,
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

function classifyStoredDestination(
  job,
  requestedActionChannel = 'external_link',
  requestedDestination = ''
) {
  if (!isNewApplicationSystemJob(job)) {
    return classifyLegacyStoredDestination(job, requestedActionChannel);
  }

  const state = resolveJobApplicationState(job);
  const candidateDest = String(requestedDestination || '').trim();

  if (requestedActionChannel === 'email_mailto' || requestedActionChannel === 'email_gmail') {
    const emailOptions = state.options.filter((o) => o.type === 'email');
    const selectedEmail =
      candidateDest && emailOptions.some((o) => o.value.toLowerCase() === candidateDest.toLowerCase())
        ? sanitizeEmail(candidateDest)
        : state.primaryEmail || sanitizeEmail(job.recruiterEmail);

    if (!selectedEmail) {
      return { error: 'No valid direct recruiter email is available for this vacancy.' };
    }

    const useGmail = requestedActionChannel === 'email_gmail';
    const mailSubject = encodeURIComponent(
      `Application for ${job.title || 'CA Vacancy'} - ${job.companyName || 'Hiring Firm'}`
    );
    return {
      actionChannel: useGmail ? 'email_gmail' : 'email_mailto',
      destinationType: useGmail ? 'gmail_web' : 'recruiter_email',
      redirectUrl: useGmail
        ? `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(selectedEmail)}&su=${mailSubject}`
        : `mailto:${selectedEmail}?subject=${mailSubject}`,
    };
  }

  // External direct destination (Google Form, ATS Portal, Official Career Page)
  const urlOptions = state.options.filter((o) => o.type !== 'email');
  let targetUrl = state.primaryUrl;

  if (candidateDest) {
    const matched = urlOptions.find(
      (o) => o.value.toLowerCase() === candidateDest.toLowerCase()
    );
    if (matched) {
      targetUrl = matched.value;
    } else {
      const ev = evaluateApplicationDestination(candidateDest, job.companyName || '');
      if (!ev.isAllowed || !ev.isSupported) {
        return { error: ev.reason };
      }
      // Verify requested destination actually belongs to this job's allowed external channels
      const belongsToJob = urlOptions.some((o) => o.value === ev.fullUrl);
      if (!belongsToJob) {
        return { error: 'Requested application URL does not belong to this vacancy.' };
      }
      targetUrl = ev.fullUrl;
    }
  }

  if (targetUrl) {
    const ev = evaluateApplicationDestination(targetUrl, job.companyName || '');
    if (!ev.isAllowed || !ev.isSupported) {
      return { error: ev.reason };
    }
    return {
      actionChannel: 'external_link',
      destinationType: ev.destinationType || 'official_website',
      redirectUrl: ev.fullUrl,
    };
  }

  if (state.effectiveMethod === 'internal') {
    return {
      error: 'Internal applications should be submitted directly through the CA Dwar application form.',
      isInternal: true,
    };
  }

  return {
    error:
      state.unavailableReason ||
      'Direct employer application details are unavailable for this vacancy and it is flagged for verification.',
    needsManualVerification: true,
  };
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
    const requestedDestination = String(
      req.body?.destinationUrl || req.body?.selectedUrl || req.body?.selectedEmail || ''
    ).trim();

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

    const resolvedDest = classifyStoredDestination(job, requestedChannel, requestedDestination);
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
