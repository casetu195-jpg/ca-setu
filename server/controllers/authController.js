import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import { User } from '../models/User.js';
import { StudentProfile } from '../models/StudentProfile.js';
import { Company } from '../models/Company.js';
import { Job } from '../models/Job.js';

function generateToken(id) {
  return jwt.sign(
    { id },
    process.env.JWT_SECRET || 'ca-setu-super-secret-jwt-key-2026',
    { expiresIn: '30d' }
  );
}

/**
 * Filter saved job references strictly against existing, currently Published, non-expired jobs.
 */
async function resolveValidSavedJobIds(rawSavedJobs = []) {
  if (!Array.isArray(rawSavedJobs) || rawSavedJobs.length === 0) {
    return [];
  }

  const uniqueObjectIds = [];
  const seen = new Set();
  for (const id of rawSavedJobs) {
    const str = String(id || '').trim();
    if (!str || seen.has(str) || !mongoose.Types.ObjectId.isValid(str)) continue;
    seen.add(str);
    uniqueObjectIds.push(new mongoose.Types.ObjectId(str));
  }

  if (uniqueObjectIds.length === 0) return [];

  const now = new Date();
  const validJobs = await Job.find({
    _id: { $in: uniqueObjectIds },
    status: 'Published',
    $or: [{ expiresAt: { $exists: false } }, { expiresAt: null }, { expiresAt: { $gt: now } }],
  })
    .select('_id')
    .lean();

  const validSet = new Set(validJobs.map((j) => String(j._id)));
  return uniqueObjectIds.map((id) => String(id)).filter((id) => validSet.has(id));
}

function sanitizePhoneInput(rawPhone) {
  if (rawPhone === undefined || rawPhone === null) return '';
  const trimmed = String(rawPhone).trim();
  if (!trimmed) return '';
  if (!/^[+\d\s()-]{7,20}$/.test(trimmed)) {
    throw new Error('Please provide a valid mobile number (7-20 digits/characters) or leave it blank.');
  }
  return trimmed;
}

async function buildAuthenticatedUserPayload(user) {
  let studentProfile = null;
  let companyId = null;
  let companyName = null;

  if (user.role === 'student') {
    studentProfile = await StudentProfile.findOne({ userId: user._id }).lean();
  } else if (user.role === 'employer') {
    const company = await Company.findOne({ userId: user._id }).lean();
    if (company) {
      companyId = company._id;
      companyName = company.name;
    }
  }

  const validSavedJobs = await resolveValidSavedJobIds(user.savedJobs || []);

  const userPayload = {
    id: user._id,
    name: user.name,
    email: user.email,
    phone: user.phone || '',
    role: user.role,
    authProvider: user.authProvider,
    avatar: user.avatar,
    companyId,
    companyName,
    savedJobs: validSavedJobs,
    privacyConsent: user.privacyConsent,
    termsConsent: user.termsConsent,
  };

  if (studentProfile) {
    userPayload.caStage = studentProfile.caStage;
    userPayload.groupsCleared = studentProfile.groupsCleared;
    userPayload.attemptsCount = studentProfile.attemptsCount;
    userPayload.city = studentProfile.city;
    userPayload.preferredCities = studentProfile.preferredCities || [];
    userPayload.preferredDomains = studentProfile.preferredDomains || [];
    userPayload.preferredWorkMode = studentProfile.preferredWorkMode;
    userPayload.linkedin = studentProfile.linkedin || '';
    userPayload.bio = studentProfile.bio || '';
    userPayload.skills = studentProfile.skills || [];
  }

  return { userPayload, profileData: studentProfile };
}

// @desc    Register a new user (Student or Employer)
// @route   POST /api/auth/register
// @access  Public
export async function register(req, res, next) {
  try {
    const {
      name,
      email,
      password,
      role,
      phone,
      companyName,
      frn,
      privacyAccepted,
      termsAccepted,
    } = req.body || {};

    if (typeof name !== 'string' || !name.trim()) {
      return res.status(400).json({ success: false, message: 'Full name is required.' });
    }
    if (typeof email !== 'string' || !email.trim()) {
      return res.status(400).json({ success: false, message: 'Valid email address is required.' });
    }
    if (typeof password !== 'string' || password.length < 6) {
      return res.status(400).json({ success: false, message: 'Password must be at least 6 characters.' });
    }

    // Prevent public registration as admin
    if (role === 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Admin accounts cannot be registered publicly.',
      });
    }

    // Enforce mandatory separate consents
    if (!privacyAccepted) {
      return res.status(400).json({
        success: false,
        message: 'You must read and agree to the CA Dwar Privacy Policy to register.',
      });
    }

    if (!termsAccepted) {
      return res.status(400).json({
        success: false,
        message: 'You must accept the CA Dwar Terms of Use to register.',
      });
    }

    let normalizedPhone = '';
    try {
      normalizedPhone = sanitizePhoneInput(phone);
    } catch (phoneErr) {
      return res.status(400).json({ success: false, message: phoneErr.message });
    }

    const normalizedEmail = String(email).toLowerCase().trim();
    const userExists = await User.findOne({ email: normalizedEmail });
    if (userExists) {
      return res.status(400).json({
        success: false,
        message: 'User already exists with this email address.',
      });
    }

    const user = await User.create({
      name: String(name).trim(),
      email: normalizedEmail,
      password,
      role: role || 'student',
      phone: normalizedPhone,
      savedJobs: [],
      authProvider: 'local',
      privacyConsent: {
        accepted: true,
        version: '1.0',
        consentedAt: new Date(),
      },
      termsConsent: {
        accepted: true,
        version: '1.0',
        consentedAt: new Date(),
      },
    });

    // Create corresponding profile
    if (user.role === 'student') {
      await StudentProfile.create({
        userId: user._id,
        caStage: 'Inter',
        groupsCleared: 'Both Groups',
        city: 'Mumbai',
      });
    } else if (user.role === 'employer') {
      await Company.create({
        userId: user._id,
        name: companyName || `${user.name} & Co.`,
        registrationNumber: frn || '100000W',
        city: 'Mumbai',
        address: 'Headquarters, India',
        isVerified: false,
      });
    }

    const { userPayload } = await buildAuthenticatedUserPayload(user);

    res.status(201).json({
      success: true,
      token: generateToken(user._id),
      user: userPayload,
    });
  } catch (error) {
    next(error);
  }
}

// @desc    Login user & get token
// @route   POST /api/auth/login
// @access  Public
export async function login(req, res, next) {
  try {
    const { email, password } = req.body || {};

    if (typeof email !== 'string' || !email.trim() || typeof password !== 'string' || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please provide both email and password.',
      });
    }

    const user = await User.findOne({ email: email.toLowerCase().trim() }).select('+password');
    if (!user || !(await user.matchPassword(password))) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      });
    }

    const { userPayload } = await buildAuthenticatedUserPayload(user);

    res.json({
      success: true,
      token: generateToken(user._id),
      user: userPayload,
    });
  } catch (error) {
    next(error);
  }
}

// @desc    Get current user profile
// @route   GET /api/auth/me
// @access  Private
export async function getMe(req, res, next) {
  try {
    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    const { userPayload, profileData } = await buildAuthenticatedUserPayload(user);

    res.json({
      success: true,
      user: userPayload,
      profile: profileData,
    });
  } catch (error) {
    next(error);
  }
}

// @desc    Update authenticated user's own profile (strictly isolated to req.user._id)
// @route   PUT /api/auth/profile
// @access  Private
export async function updateProfile(req, res, next) {
  try {
    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    const {
      name,
      phone,
      caStage,
      groupsCleared,
      attemptsCount,
      city,
      preferredWorkMode,
      preferredCities,
      preferredDomains,
      linkedin,
      bio,
      skills,
    } = req.body || {};

    if (name !== undefined) {
      const trimmedName = String(name).trim();
      if (!trimmedName) {
        return res.status(400).json({ success: false, message: 'Full name cannot be empty.' });
      }
      user.name = trimmedName;
    }

    if (phone !== undefined) {
      try {
        user.phone = sanitizePhoneInput(phone);
      } catch (phoneErr) {
        return res.status(400).json({ success: false, message: phoneErr.message });
      }
    }

    await user.save();

    if (user.role === 'student') {
      const profileUpdate = {};
      if (['Inter', 'Final', 'Qualified'].includes(caStage)) profileUpdate.caStage = caStage;
      if (['Both Groups', 'Group 1 Only', 'Group 2 Only'].includes(groupsCleared)) {
        profileUpdate.groupsCleared = groupsCleared;
      }
      if (attemptsCount !== undefined && !Number.isNaN(Number(attemptsCount))) {
        profileUpdate.attemptsCount = Math.max(1, Number(attemptsCount));
      }
      if (city !== undefined) profileUpdate.city = String(city).trim() || 'Mumbai';
      if (['On-site', 'Hybrid', 'Remote'].includes(preferredWorkMode)) {
        profileUpdate.preferredWorkMode = preferredWorkMode;
      }
      if (Array.isArray(preferredCities)) {
        profileUpdate.preferredCities = preferredCities.map((c) => String(c).trim()).filter(Boolean);
      }
      if (Array.isArray(preferredDomains)) {
        profileUpdate.preferredDomains = preferredDomains.map((d) => String(d).trim()).filter(Boolean);
      }
      if (linkedin !== undefined) profileUpdate.linkedin = String(linkedin).trim();
      if (bio !== undefined) profileUpdate.bio = String(bio).trim();
      if (Array.isArray(skills)) {
        profileUpdate.skills = skills.map((s) => String(s).trim()).filter(Boolean);
      }

      await StudentProfile.findOneAndUpdate(
        { userId: user._id },
        {
          $setOnInsert: {
            userId: user._id,
            caStage: profileUpdate.caStage || 'Inter',
            groupsCleared: profileUpdate.groupsCleared || 'Both Groups',
          },
          $set: profileUpdate,
        },
        { upsert: true, new: true, runValidators: true }
      );
    }

    const { userPayload, profileData } = await buildAuthenticatedUserPayload(user);
    res.json({
      success: true,
      user: userPayload,
      profile: profileData,
    });
  } catch (error) {
    next(error);
  }
}

// @desc    Get authenticated user's valid bookmarked vacancies
// @route   GET /api/auth/saved-jobs
// @access  Private
export async function getSavedJobs(req, res, next) {
  try {
    const user = await User.findById(req.user._id).select('savedJobs');
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    const validIds = await resolveValidSavedJobIds(user.savedJobs || []);
    res.json({
      success: true,
      savedJobs: validIds,
    });
  } catch (error) {
    next(error);
  }
}

// @desc    Toggle a saved/bookmarked vacancy strictly for req.user._id
// @route   PUT /api/auth/saved-jobs/:jobId
// @access  Private
export async function toggleSavedJob(req, res, next) {
  try {
    const { jobId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(jobId)) {
      return res.status(400).json({ success: false, message: 'Invalid vacancy ID.' });
    }

    const user = await User.findById(req.user._id).select('savedJobs');
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }

    const alreadySaved = (user.savedJobs || []).some((id) => String(id) === String(jobId));

    if (alreadySaved) {
      await User.findByIdAndUpdate(req.user._id, {
        $pull: { savedJobs: new mongoose.Types.ObjectId(jobId) },
      });
    } else {
      const job = await Job.findById(jobId).select('_id status expiresAt');
      if (!job || job.status !== 'Published' || (job.expiresAt && new Date(job.expiresAt) <= new Date())) {
        return res.status(404).json({
          success: false,
          message: 'This vacancy is no longer active and cannot be bookmarked.',
        });
      }
      await User.findByIdAndUpdate(req.user._id, {
        $addToSet: { savedJobs: job._id },
      });
    }

    const updatedUser = await User.findById(req.user._id).select('savedJobs');
    const validIds = await resolveValidSavedJobIds(updatedUser?.savedJobs || []);

    res.json({
      success: true,
      saved: !alreadySaved,
      savedJobs: validIds,
    });
  } catch (error) {
    next(error);
  }
}

// @desc    Google OAuth Sign-in & Sign-up
// @route   POST /api/auth/google
// @access  Public
export async function googleAuth(req, res, next) {
  try {
    const { credential } = req.body || {};
    if (typeof credential !== 'string' || !credential.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Google ID token credential is required.',
      });
    }

    // Verify token with Google's official tokeninfo endpoint
    const googleRes = await fetch(
      `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(credential)}`
    );

    if (!googleRes.ok) {
      return res.status(401).json({
        success: false,
        message: 'Invalid or expired Google credential token.',
      });
    }

    const payload = await googleRes.json();
    if (!payload.email) {
      return res.status(400).json({
        success: false,
        message: 'Unable to retrieve verified email from Google account.',
      });
    }

    // Strict verification of email ownership
    if (payload.email_verified !== 'true' && payload.email_verified !== true) {
      return res.status(403).json({
        success: false,
        message: 'Google email address is not verified by Google.',
      });
    }

    // Audience verification if GOOGLE_CLIENT_ID configured
    if (process.env.GOOGLE_CLIENT_ID && payload.aud !== process.env.GOOGLE_CLIENT_ID) {
      return res.status(401).json({
        success: false,
        message: 'Google token audience mismatch.',
      });
    }

    const email = payload.email.toLowerCase().trim();
    let user = await User.findOne({ email });
    let isNewUser = false;

    if (user) {
      if (!user.googleId) {
        user.googleId = payload.sub;
      }
      if (!user.avatar && payload.picture) {
        user.avatar = payload.picture;
      }
      await user.save();
    } else {
      // New user registration via Google: strictly student role (never escalated), no fabricated phone
      isNewUser = true;
      user = await User.create({
        name: payload.name || email.split('@')[0],
        email,
        phone: '',
        savedJobs: [],
        authProvider: 'google',
        googleId: payload.sub,
        avatar: payload.picture,
        role: 'student',
        privacyConsent: {
          accepted: false,
          version: '1.0',
        },
        termsConsent: {
          accepted: false,
          version: '1.0',
        },
      });

      await StudentProfile.create({
        userId: user._id,
        caStage: 'Inter',
        groupsCleared: 'Both Groups',
        city: 'Mumbai',
      });
    }

    const { userPayload } = await buildAuthenticatedUserPayload(user);

    res.json({
      success: true,
      token: generateToken(user._id),
      isNewUser,
      user: userPayload,
    });
  } catch (error) {
    next(error);
  }
}

// @desc    Record mandatory Privacy Policy & Terms of Use consent
// @route   POST /api/auth/consent
// @access  Private
export async function recordConsent(req, res, next) {
  try {
    const { privacyAccepted, termsAccepted, privacyVersion, termsVersion } = req.body || {};
    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User account not found.' });
    }

    if (privacyAccepted) {
      user.privacyConsent = {
        accepted: true,
        version: privacyVersion || '1.0',
        consentedAt: new Date(),
      };
    }

    if (termsAccepted) {
      user.termsConsent = {
        accepted: true,
        version: termsVersion || '1.0',
        consentedAt: new Date(),
      };
    }

    await user.save();

    res.json({
      success: true,
      message: 'Consent records updated successfully.',
      privacyConsent: user.privacyConsent,
      termsConsent: user.termsConsent,
    });
  } catch (error) {
    next(error);
  }
}
