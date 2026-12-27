import mongoose from 'mongoose';
import { Job } from '../models/Job.js';
import { Company } from '../models/Company.js';
import { Application } from '../models/Application.js';
import { ApplyClick } from '../models/ApplyClick.js';
import {
  NEW_APPLICATION_SYSTEM_CUTOFF_MS,
  evaluateApplicationDestination,
  evaluateLegacyApplicationDestination,
  isNewApplicationSystemJob,
  resolveJobApplicationState,
} from '../utils/applicationDestination.js';

// @desc    Get all published jobs with multi-facet filters
// @route   GET /api/jobs
// @access  Public
export async function getJobs(req, res, next) {
  try {
    const { category, city, domain, workMode, groups, stipend, q, sort, status, page, limit } = req.query;

    const toArray = (val) => {
      if (!val) return [];
      const arr = Array.isArray(val) ? val : [val];
      return arr
        .flatMap((v) => String(v).split(','))
        .map((v) => v.trim())
        .filter(Boolean);
    };

    const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

    const andConditions = [];
    const query = {};
    if (status && status !== 'all') {
      query.status = status;
    } else if (!status) {
      query.status = 'Published';
    }

    if (category && category !== 'all') query.category = category;

    const cities = toArray(city);
    if (cities.length > 0) {
      const cityRegexes = cities.flatMap((c) => {
        const lower = c.toLowerCase();
        if (lower === 'gurugram' || lower === 'gurgaon') {
          return [{ city: /gurugram/i }, { city: /gurgaon/i }];
        }
        return [{ city: new RegExp(escapeRegex(c), 'i') }];
      });
      andConditions.push({ $or: cityRegexes });
    }

    const domains = toArray(domain);
    if (domains.length > 0) {
      const domainRegexes = domains.map((d) => {
        const pattern = escapeRegex(d.replace(/-/g, ' ')).replace(/\s+/g, '[\\s&-]*');
        return { domain: new RegExp(pattern, 'i') };
      });
      andConditions.push({ $or: domainRegexes });
    }

    if (workMode) query.workMode = workMode;
    if (groups) query.requiredGroups = groups;

    const stipends = toArray(stipend);
    if (stipends.includes('disclosed')) {
      andConditions.push({
        $or: [{ stipendMin: { $gt: 0 } }, { stipendMax: { $gt: 0 } }],
      });
    }

    if (q) {
      const qRegex = new RegExp(escapeRegex(q.trim()), 'i');
      andConditions.push({
        $or: [
          { title: qRegex },
          { companyName: qRegex },
          { domain: qRegex },
          { city: qRegex },
          { description: qRegex },
        ],
      });
    }

    if (andConditions.length > 0) {
      query.$and = andConditions;
    }

    let sortOption = { createdAt: -1 };
    if (sort === 'stipend') sortOption = { stipendMax: -1, stipendMin: -1 };

    const jobs = await Job.find(query)
      .select('-__v')
      .populate('companyId', 'userId name firmType registrationNumber city address website logo initials isVerified')
      .sort(sortOption);

    const normalizedJobs = jobs.map((job) => {
      const j = job.toObject ? job.toObject() : { ...job };
      if (j.category === 'industrial-training') {
        if (
          !j.eligibility ||
          j.eligibility.includes('18 months') ||
          j.eligibility.includes('9-12 months') ||
          j.eligibility === 'CA Final student with 12 months minimum training completed' ||
          j.eligibility === 'CA Finalist with deep interest in public stock markets'
        ) {
          j.eligibility = 'CA Finalist with min 12 months of completed articleship';
        }
      }

      // Apply new Cases A-E resolver strictly for vacancies created from 28 Dec 2026 00:00 IST onwards
      if (isNewApplicationSystemJob(j)) {
        const resolvedApp = resolveJobApplicationState(j);
        j.resolvedApplication = resolvedApp;
        if (!j.applicationMethod) {
          j.applicationMethod = resolvedApp.effectiveMethod;
        }
      } else if (!j.applicationMethod) {
        if (j.applicationLink && j.applicationLink.trim()) {
          j.applicationMethod = 'external';
        } else if (j.recruiterEmail && j.recruiterEmail.trim()) {
          j.applicationMethod = 'email';
        } else {
          j.applicationMethod = 'internal';
        }
      }

      // Reliable identification for Admin verification badge
      if (j.isAdminVerified === undefined || j.isAdminVerified === null) {
        if (
          j.postedByRole === 'admin' ||
          j.postingSource === 'admin_dashboard' ||
          (j.companyId && j.companyId.registrationNumber === 'VERIFIED-PARTNER')
        ) {
          j.isAdminVerified = true;
          j.postedByRole = 'admin';
          j.postingSource = 'admin_dashboard';
          j.verifiedAt = j.verifiedAt || j.createdAt;
        } else {
          j.isAdminVerified = false;
          j.postedByRole = 'employer';
        }
      }

      return j;
    });

    const total = normalizedJobs.length;
    if (page !== undefined) {
      const pageNum = Math.max(1, parseInt(page, 10) || 1);
      const limitNum = Math.max(1, Math.min(100, parseInt(limit, 10) || 12));
      const start = (pageNum - 1) * limitNum;
      const pagedJobs = normalizedJobs.slice(start, start + limitNum);
      return res.json({
        success: true,
        count: pagedJobs.length,
        total,
        page: pageNum,
        totalPages: Math.max(1, Math.ceil(total / limitNum)),
        jobs: pagedJobs,
      });
    }

    res.json({
      success: true,
      count: total,
      total,
      jobs: normalizedJobs,
    });
  } catch (error) {
    next(error);
  }
}

// @desc    Get live active vacancies and applications submitted per category
// @route   GET /api/jobs/category-stats
// @access  Public
export async function getCategoryStats(req, res, next) {
  try {
    const now = new Date();

    // 1. Match only active, published, non-expired vacancies
    const activeMatch = {
      status: 'Published',
      $or: [
        { expiresAt: { $exists: false } },
        { expiresAt: null },
        { expiresAt: { $gt: now } },
      ],
    };

    const activeJobCounts = await Job.aggregate([
      { $match: activeMatch },
      {
        $group: {
          _id: '$category',
          count: { $sum: 1 },
        },
      },
    ]);

    // 2. Count internal portal application records per category
    const applicationCounts = await Application.aggregate([
      {
        $lookup: {
          from: 'jobs',
          let: { jId: '$jobId' },
          pipeline: [
            {
              $match: {
                $expr: {
                  $or: [
                    { $eq: ['$_id', '$$jId'] },
                    { $eq: [{ $toString: '$_id' }, { $toString: '$$jId' }] },
                  ],
                },
              },
            },
            { $project: { category: 1 } },
          ],
          as: 'job',
        },
      },
      { $unwind: '$job' },
      {
        $group: {
          _id: '$job.category',
          count: { $sum: 1 },
        },
      },
    ]);

    // 3. Count tracked Apply Now destination clicks per category
    const applyClickCounts = await ApplyClick.aggregate([
      {
        $lookup: {
          from: 'jobs',
          localField: 'jobId',
          foreignField: '_id',
          as: 'job',
        },
      },
      {
        $project: {
          resolvedCategory: {
            $ifNull: [{ $arrayElemAt: ['$job.category', 0] }, '$categorySnapshot'],
          },
        },
      },
      {
        $group: {
          _id: '$resolvedCategory',
          count: { $sum: 1 },
        },
      },
    ]);

    const stats = {
      articleship: {
        activeOpenings: 0,
        internalApplications: 0,
        externalApplyClicks: 0,
        applicationsSubmitted: 0,
      },
      'industrial-training': {
        activeOpenings: 0,
        internalApplications: 0,
        externalApplyClicks: 0,
        applicationsSubmitted: 0,
      },
      'ca-jobs': {
        activeOpenings: 0,
        internalApplications: 0,
        externalApplyClicks: 0,
        applicationsSubmitted: 0,
      },
    };

    activeJobCounts.forEach((item) => {
      if (item._id && stats[item._id]) {
        stats[item._id].activeOpenings = item.count;
      }
    });

    applicationCounts.forEach((item) => {
      if (item._id && stats[item._id]) {
        stats[item._id].internalApplications = item.count;
        stats[item._id].applicationsSubmitted += item.count;
      }
    });

    applyClickCounts.forEach((item) => {
      if (item._id && stats[item._id]) {
        stats[item._id].externalApplyClicks = item.count;
        stats[item._id].applicationsSubmitted += item.count;
      }
    });

    res.json({
      success: true,
      stats,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    next(error);
  }
}

// @desc    Get single job by ID
// @route   GET /api/jobs/:id
// @access  Public
export async function getJobById(req, res, next) {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({ success: false, message: `Resource not found with id of ${req.params.id}` });
    }
    const job = await Job.findById(req.params.id).populate('companyId');
    if (!job) {
      return res.status(404).json({ success: false, message: 'Job vacancy not found' });
    }
    const jobObj = job.toObject ? job.toObject() : { ...job };
    if (jobObj.category === 'industrial-training') {
      if (
        !jobObj.eligibility ||
        jobObj.eligibility.includes('18 months') ||
        jobObj.eligibility.includes('9-12 months') ||
        jobObj.eligibility === 'CA Final student with 12 months minimum training completed' ||
        jobObj.eligibility === 'CA Finalist with deep interest in public stock markets'
      ) {
        jobObj.eligibility = 'CA Finalist with min 12 months of completed articleship';
      }
    }

    if (isNewApplicationSystemJob(jobObj)) {
      const resolvedApp = resolveJobApplicationState(jobObj);
      jobObj.resolvedApplication = resolvedApp;
      if (!jobObj.applicationMethod) {
        jobObj.applicationMethod = resolvedApp.effectiveMethod;
      }
    } else if (!jobObj.applicationMethod) {
      if (jobObj.applicationLink && jobObj.applicationLink.trim()) {
        jobObj.applicationMethod = 'external';
      } else if (jobObj.recruiterEmail && jobObj.recruiterEmail.trim()) {
        jobObj.applicationMethod = 'email';
      } else {
        jobObj.applicationMethod = 'internal';
      }
    }

    // Reliable identification for Admin verification badge
    if (jobObj.isAdminVerified === undefined || jobObj.isAdminVerified === null) {
      if (
        jobObj.postedByRole === 'admin' ||
        jobObj.postingSource === 'admin_dashboard' ||
        (jobObj.companyId && jobObj.companyId.registrationNumber === 'VERIFIED-PARTNER')
      ) {
        jobObj.isAdminVerified = true;
        jobObj.postedByRole = 'admin';
        jobObj.postingSource = 'admin_dashboard';
        jobObj.verifiedAt = jobObj.verifiedAt || jobObj.createdAt;
      } else {
        jobObj.isAdminVerified = false;
        jobObj.postedByRole = 'employer';
      }
    }

    res.json({ success: true, job: jobObj });
  } catch (error) {
    next(error);
  }
}

// @desc    Create new job posting (Employer or Admin)
// @route   POST /api/jobs
// @access  Private (Employer / Admin)
export async function createJob(req, res, next) {
  try {
    req.body = req.body || {};
    const isAdmin = req.user.role === 'admin';
    const rawCompanyName = (req.body.companyName || '').trim();

    if (!rawCompanyName && isAdmin) {
      return res.status(400).json({ success: false, message: 'Company / Firm Name is required.' });
    }

    let company = null;

    if (isAdmin) {
      // Admin posting on behalf of any specified hiring company
      const escapedName = rawCompanyName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      company = await Company.findOne({ name: new RegExp(`^${escapedName}$`, 'i') });
      if (!company) {
        company = await Company.create({
          userId: req.user._id,
          name: rawCompanyName,
          firmType: 'Corporate / MNC',
          registrationNumber: 'VERIFIED-PARTNER',
          city: req.body.city || 'Mumbai',
          address: 'India',
          isVerified: true,
        });
      }
    } else {
      // Regular employer posting for their own registered company
      company = await Company.findOne({ userId: req.user._id });
      if (!company) {
        return res.status(400).json({
          success: false,
          message: 'Employer profile not found. Please complete company registration first.',
        });
      }
    }

    let eligibility = req.body.eligibility;
    if (req.body.category === 'industrial-training') {
      if (!eligibility || !eligibility.trim()) {
        eligibility = 'CA Finalist with min 12 months of completed articleship';
      }
    }

    // Application Method & Destination Validation
    let applicationMethod = req.body.applicationMethod;
    if (!applicationMethod) {
      if (req.body.applicationLink && req.body.applicationLink.trim()) {
        applicationMethod = 'external';
      } else if (req.body.recruiterEmail && req.body.recruiterEmail.trim()) {
        applicationMethod = 'email';
      } else {
        applicationMethod = 'internal';
      }
    }

    let applicationLink = (req.body.applicationLink || '').trim();
    let recruiterEmail = (req.body.recruiterEmail || '').trim();

    if (applicationMethod === 'external') {
      if (!applicationLink) {
        return res.status(400).json({ success: false, message: 'Application URL is required for External Link method.' });
      }
      if (Date.now() >= NEW_APPLICATION_SYSTEM_CUTOFF_MS) {
        const destCheck = evaluateApplicationDestination(applicationLink, rawCompanyName || company.name);
        if (!destCheck.isAllowed || !destCheck.isSupported) {
          return res.status(400).json({ success: false, message: destCheck.reason });
        }
        applicationLink = destCheck.fullUrl;
      } else {
        const legacyCheck = evaluateLegacyApplicationDestination(applicationLink);
        if (!legacyCheck.isAllowed) {
          if (!applicationLink.startsWith('http://') && !applicationLink.startsWith('https://')) {
            applicationLink = 'https://' + applicationLink;
          }
          try {
            new URL(applicationLink);
          } catch {
            return res.status(400).json({ success: false, message: 'Please provide a valid application URL.' });
          }
        } else {
          applicationLink = legacyCheck.fullUrl;
        }
      }
    } else if (applicationMethod === 'email') {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!recruiterEmail || !emailRegex.test(recruiterEmail)) {
        return res.status(400).json({ success: false, message: 'Please provide a valid application email address.' });
      }
    }

    // Stipend / Salary handling: optional for Admin, required for regular Employers
    let stipendMin = req.body.stipendMin !== undefined && req.body.stipendMin !== '' && req.body.stipendMin !== null
      ? Number(req.body.stipendMin)
      : undefined;
    let stipendMax = req.body.stipendMax !== undefined && req.body.stipendMax !== '' && req.body.stipendMax !== null
      ? Number(req.body.stipendMax)
      : undefined;

    if (!isAdmin) {
      if (stipendMin === undefined || isNaN(stipendMin) || stipendMax === undefined || isNaN(stipendMax)) {
        return res.status(400).json({ success: false, message: 'Minimum and Maximum stipend / salary are required for employer postings.' });
      }
    }

    const jobData = {
      title: req.body.title,
      category: req.body.category,
      categoryName: req.body.categoryName,
      domain: req.body.domain,
      city: req.body.city,
      workMode: req.body.workMode,
      openVacancies: req.body.openVacancies,
      requiredGroups: req.body.requiredGroups,
      attempts: req.body.attempts,
      deadline: req.body.deadline,
      description: req.body.description,
      responsibilities: req.body.responsibilities,
      whatYouWillLearn: req.body.whatYouWillLearn,
      requiredSkills: req.body.requiredSkills,
      preferredSkills: req.body.preferredSkills,
      stipendPeriod: req.body.stipendPeriod,
      stipendMin: stipendMin !== undefined && !isNaN(stipendMin) ? stipendMin : undefined,
      stipendMax: stipendMax !== undefined && !isNaN(stipendMax) ? stipendMax : undefined,
      isFeatured: isAdmin ? Boolean(req.body.isFeatured) : false,
      postedByRole: isAdmin ? 'admin' : 'employer',
      postingSource: isAdmin ? 'admin_dashboard' : 'employer_portal',
      isAdminVerified: isAdmin ? true : false,
      verifiedAt: isAdmin ? new Date() : null,
      applicationMethod,
      applicationLink: applicationMethod === 'external' ? applicationLink : '',
      recruiterEmail: applicationMethod === 'email' ? recruiterEmail : '',
      eligibility: eligibility || req.body.eligibility,
      companyId: company._id,
      companyName: isAdmin ? rawCompanyName : company.name,
      status: isAdmin ? (req.body.status || 'Published') : (company.isVerified ? 'Published' : 'Pending Review'),
    };

    const job = await Job.create(jobData);
    res.status(201).json({ success: true, job });
  } catch (error) {
    next(error);
  }
}

// @desc    Update job status (Pause, Close, Draft) or edit details
// @route   PUT /api/jobs/:id
// @access  Private (Employer / Admin)
export async function updateJob(req, res, next) {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({ success: false, message: 'Job not found' });
    }
    req.body = req.body || {};
    let job = await Job.findById(req.params.id);
    if (!job) {
      return res.status(404).json({ success: false, message: 'Job not found' });
    }

    // Non-admin can only update their own company's jobs
    if (req.user.role !== 'admin') {
      const company = await Company.findOne({ userId: req.user._id });
      if (!company || String(job.companyId) !== String(company._id)) {
        return res.status(403).json({ success: false, message: 'Not authorized to update this job' });
      }
    }

    // If companyName is modified by admin, locate or create matching company record
    if (req.user.role === 'admin' && req.body.companyName && req.body.companyName.trim() !== job.companyName) {
      const rawCompanyName = req.body.companyName.trim();
      const escapedName = rawCompanyName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      let company = await Company.findOne({ name: new RegExp(`^${escapedName}$`, 'i') });
      if (!company) {
        company = await Company.create({
          userId: req.user._id,
          name: rawCompanyName,
          firmType: 'Corporate / MNC',
          registrationNumber: 'VERIFIED-PARTNER',
          city: req.body.city || job.city || 'Mumbai',
          address: 'India',
          isVerified: true,
        });
      }
      req.body.companyId = company._id;
    }

    if (
      (req.body.category === 'industrial-training' || (!req.body.category && job.category === 'industrial-training')) &&
      req.body.eligibility !== undefined &&
      !req.body.eligibility.trim()
    ) {
      req.body.eligibility = 'CA Finalist with min 12 months of completed articleship';
    }

    if (req.body.applicationMethod !== undefined) {
      const method = req.body.applicationMethod;
      if (method === 'external') {
        let link = (req.body.applicationLink || '').trim();
        if (!link) {
          return res.status(400).json({ success: false, message: 'Application URL is required for External Link method.' });
        }
        if (isNewApplicationSystemJob(job)) {
          const destCheck = evaluateApplicationDestination(link, req.body.companyName || job.companyName);
          if (!destCheck.isAllowed || !destCheck.isSupported) {
            return res.status(400).json({ success: false, message: destCheck.reason });
          }
          req.body.applicationLink = destCheck.fullUrl;
        } else {
          if (!link.startsWith('http://') && !link.startsWith('https://')) {
            link = 'https://' + link;
          }
          try {
            new URL(link);
            req.body.applicationLink = link;
          } catch {
            return res.status(400).json({ success: false, message: 'Please provide a valid application URL.' });
          }
        }
      } else if (method === 'email') {
        const email = (req.body.recruiterEmail || '').trim();
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!email || !emailRegex.test(email)) {
          return res.status(400).json({ success: false, message: 'Please provide a valid application email address.' });
        }
        req.body.recruiterEmail = email;
      }
    }

    if (req.user.role !== 'admin') {
      // Prevent privilege escalation or tampering with protected fields by non-admin employers
      const allowedEmployerFields = [
        'title',
        'category',
        'categoryName',
        'domain',
        'city',
        'workMode',
        'stipendMin',
        'stipendMax',
        'stipendPeriod',
        'openVacancies',
        'requiredGroups',
        'attempts',
        'eligibility',
        'deadline',
        'description',
        'responsibilities',
        'whatYouWillLearn',
        'requiredSkills',
        'preferredSkills',
        'applicationMethod',
        'applicationLink',
        'recruiterEmail',
        'status',
      ];
      const sanitizedUpdate = {};
      for (const field of allowedEmployerFields) {
        if (req.body[field] !== undefined) {
          sanitizedUpdate[field] = req.body[field];
        }
      }

      // Unverified employers cannot self-publish via PUT /api/jobs/:id
      if (sanitizedUpdate.status === 'Published') {
        const company = await Company.findOne({ userId: req.user._id }).select('isVerified');
        if (!company?.isVerified) {
          sanitizedUpdate.status = 'Pending Review';
        }
      }

      req.body = sanitizedUpdate;
    }

    job = await Job.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });

    res.json({ success: true, job });
  } catch (error) {
    next(error);
  }
}

// @desc    Delete job posting
// @route   DELETE /api/jobs/:id
// @access  Private (Employer / Admin)
export async function deleteJob(req, res, next) {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({ success: false, message: 'Job vacancy not found' });
    }
    const job = await Job.findById(req.params.id);
    if (!job) {
      return res.status(404).json({ success: false, message: 'Job vacancy not found' });
    }

    // Admins can delete any job; Employers can only delete their own
    if (req.user.role !== 'admin') {
      const company = await Company.findOne({ userId: req.user._id });
      if (!company || String(job.companyId) !== String(company._id)) {
        return res.status(403).json({ success: false, message: 'Not authorized to delete this job' });
      }
    }

    await Job.findByIdAndDelete(req.params.id);
    res.json({ success: true, message: 'Job deleted successfully' });
  } catch (error) {
    next(error);
  }
}
