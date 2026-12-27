import React, { createContext, useContext, useState, useEffect, useMemo, useCallback } from 'react';
import {
  initialJobs,
  initialCompanies,
  initialCategories,
  initialCities,
  initialDomains,
} from '../services/mockData';
import { jobsAPI, applicationsAPI, adminAPI, authAPI } from '../services/api';
import { useAuth } from './AuthContext';

const JobContext = createContext(null);

function getScopedSavedJobsKey(userId) {
  return userId ? `cadwar_saved_jobs_${userId}` : null;
}

function readUserScopedSavedJobs(user) {
  if (!user?.id) return [];
  if (Array.isArray(user.savedJobs)) {
    return Array.from(new Set(user.savedJobs.map((id) => String(id)).filter(Boolean)));
  }
  try {
    const key = getScopedSavedJobsKey(user.id);
    const raw = key ? localStorage.getItem(key) : null;
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? Array.from(new Set(parsed.map(String).filter(Boolean))) : [];
  } catch {
    return [];
  }
}

export function JobProvider({ children }) {
  const { user, isAuthenticated } = useAuth();
  const currentUserId = user?.id ? String(user.id) : null;

  const [jobs, setJobs] = useState(() => {
    try {
      const saved = localStorage.getItem('ca_setu_jobs');
      return saved ? JSON.parse(saved) : initialJobs;
    } catch {
      return initialJobs;
    }
  });

  const [companies, setCompanies] = useState(() => {
    try {
      const saved = localStorage.getItem('ca_setu_companies');
      return saved ? JSON.parse(saved) : initialCompanies;
    } catch {
      return initialCompanies;
    }
  });

  // Never initialize user applications from hardcoded Aman Sharma mock data
  const [applications, setApplications] = useState([]);
  const [applyClicks, setApplyClicks] = useState([]);

  // Initialize strictly from authenticated user's persisted bookmarks (never pre-populate defaults)
  const [rawSavedJobIds, setRawSavedJobIds] = useState(() =>
    user?.id ? readUserScopedSavedJobs(user) : []
  );

  const [categoryStats, setCategoryStats] = useState({
    articleship: { activeOpenings: 0, applicationsSubmitted: 0 },
    'industrial-training': { activeOpenings: 0, applicationsSubmitted: 0 },
    'ca-jobs': { activeOpenings: 0, applicationsSubmitted: 0 },
  });
  const [categoryStatsLoading, setCategoryStatsLoading] = useState(true);
  const [jobsLoading, setJobsLoading] = useState(true);

  const refreshCategoryStats = useCallback(async () => {
    try {
      const res = await jobsAPI.getCategoryStats();
      if (res.data?.success && res.data.stats) {
        setCategoryStats(res.data.stats);
        return res.data.stats;
      }
    } catch {
      const now = new Date();
      const fallback = {
        articleship: {
          activeOpenings: jobs.filter(
            (j) =>
              j.category === 'articleship' &&
              j.status === 'Published' &&
              (!j.expiresAt || new Date(j.expiresAt) > now)
          ).length,
          applicationsSubmitted: 0,
        },
        'industrial-training': {
          activeOpenings: jobs.filter(
            (j) =>
              j.category === 'industrial-training' &&
              j.status === 'Published' &&
              (!j.expiresAt || new Date(j.expiresAt) > now)
          ).length,
          applicationsSubmitted: 0,
        },
        'ca-jobs': {
          activeOpenings: jobs.filter(
            (j) =>
              j.category === 'ca-jobs' &&
              j.status === 'Published' &&
              (!j.expiresAt || new Date(j.expiresAt) > now)
          ).length,
          applicationsSubmitted: 0,
        },
      };
      setCategoryStats(fallback);
      return fallback;
    } finally {
      setCategoryStatsLoading(false);
    }
  }, [jobs]);

  const refreshApplications = useCallback(async () => {
    if (!currentUserId || !user?.role) {
      setApplications([]);
      return;
    }
    try {
      const token = localStorage.getItem('ca_setu_token');
      if (!token) {
        setApplications([]);
        return;
      }

      let res = null;
      if (user.role === 'admin') {
        res = await applicationsAPI.getAllApplications();
      } else if (user.role === 'employer') {
        res = await applicationsAPI.getEmployerApplications();
      } else if (user.role === 'student') {
        res = await applicationsAPI.getMyApplications();
      }

      if (res?.data?.success && Array.isArray(res.data.applications)) {
        const normalized = res.data.applications.map((a) => ({
          ...a,
          id: a._id || a.id,
          jobId: a.jobId?._id || a.jobId?.id || a.jobId,
          job: a.jobId,
        }));
        setApplications(normalized);
      }
    } catch {
      // Keep current array empty rather than leaking another user's cached records
    }
  }, [currentUserId, user?.role]);

  // Fetch public live jobs and category stats on initial mount
  useEffect(() => {
    // Purge legacy polluted global keys so existing browsers recover cleanly
    try {
      localStorage.removeItem('ca_setu_saved_jobs');
      localStorage.removeItem('ca_setu_applications');
    } catch {}

    jobsAPI
      .getJobs()
      .then((res) => {
        if (res.data?.success && res.data.jobs && res.data.jobs.length > 0) {
          const normalized = res.data.jobs.map((j) => ({
            ...j,
            id: j._id || j.id,
            companyId: j.companyId?._id || j.companyId?.id || j.companyId,
            companyObj: j.companyId && typeof j.companyId === 'object' ? j.companyId : null,
          }));
          setJobs(normalized);

          // Merge populated companies from live database so employer/company pages resolve real entities
          const liveCompanyMap = new Map();
          normalized.forEach((j) => {
            if (j.companyObj && (j.companyObj._id || j.companyObj.id)) {
              const cid = String(j.companyObj._id || j.companyObj.id);
              if (!liveCompanyMap.has(cid)) {
                liveCompanyMap.set(cid, { ...j.companyObj, id: cid });
              }
            }
          });
          if (liveCompanyMap.size > 0) {
            setCompanies((prev) => {
              const merged = new Map(prev.map((c) => [String(c.id || c._id), c]));
              for (const [cid, comp] of liveCompanyMap.entries()) {
                merged.set(cid, comp);
              }
              return Array.from(merged.values());
            });
          }
        }
      })
      .catch(() => {})
      .finally(() => {
        setJobsLoading(false);
      });

    refreshCategoryStats();
  }, []);

  const refreshApplyClicks = useCallback(async () => {
    if (!currentUserId || user?.role !== 'student') {
      setApplyClicks([]);
      return;
    }
    try {
      const token = localStorage.getItem('ca_setu_token');
      if (!token) {
        setApplyClicks([]);
        return;
      }
      const res = await applicationsAPI.getMyApplyClicks();
      if (res?.data?.success && Array.isArray(res.data.clicks)) {
        const normalized = res.data.clicks.map((c) => ({
          ...c,
          id: c._id || c.id,
          jobId: c.jobId?._id || c.jobId?.id || c.jobId,
          job: c.jobId && typeof c.jobId === 'object' ? c.jobId : null,
        }));
        setApplyClicks(normalized);
      }
    } catch {
      // Keep empty rather than leaking cached history from another account
    }
  }, [currentUserId, user?.role]);

  // Re-sync user-scoped bookmarks and applications whenever authenticated user changes or logs out
  useEffect(() => {
    if (!isAuthenticated || !currentUserId) {
      setRawSavedJobIds([]);
      setApplications([]);
      setApplyClicks([]);
      return;
    }

    // Immediately switch to current user's known bookmarks & clear stale other-user apps
    setApplications([]);
    setApplyClicks([]);
    setRawSavedJobIds(readUserScopedSavedJobs(user));

    refreshApplications();
    refreshApplyClicks();

    authAPI
      .getSavedJobs()
      .then((res) => {
        if (res.data?.success && Array.isArray(res.data.savedJobs)) {
          const serverIds = Array.from(
            new Set(res.data.savedJobs.map((id) => String(id)).filter(Boolean))
          );
          setRawSavedJobIds(serverIds);
          try {
            const key = getScopedSavedJobsKey(currentUserId);
            if (key) localStorage.setItem(key, JSON.stringify(serverIds));
          } catch {}
        }
      })
      .catch(() => {});
  }, [isAuthenticated, currentUserId, user?.savedJobs, refreshApplications, refreshApplyClicks]);

  // Persist user-scoped bookmarks when authenticated
  useEffect(() => {
    if (!currentUserId) return;
    try {
      const key = getScopedSavedJobsKey(currentUserId);
      if (key) localStorage.setItem(key, JSON.stringify(rawSavedJobIds));
    } catch {}
  }, [currentUserId, rawSavedJobIds]);

  // Persist lightweight jobs cache only when small enough to avoid blocking UI thread or exceeding storage quota
  useEffect(() => {
    try {
      if (jobs.length <= 250) {
        localStorage.setItem('ca_setu_jobs', JSON.stringify(jobs));
      } else {
        localStorage.removeItem('ca_setu_jobs');
      }
    } catch {}
  }, [jobs]);

  useEffect(() => {
    try {
      localStorage.setItem('ca_setu_companies', JSON.stringify(companies));
    } catch {}
  }, [companies]);

  // Compute valid, active, non-expired saved jobs so bookmark count and list ALWAYS agree
  const savedJobs = useMemo(() => {
    if (rawSavedJobIds.length === 0) return [];
    const savedSet = new Set(rawSavedJobIds.map(String));
    const now = new Date();
    const seen = new Set();
    const valid = [];

    for (const j of jobs) {
      const jid = String(j.id || j._id || '');
      if (!jid || seen.has(jid) || !savedSet.has(jid)) continue;
      if (j.status !== 'Published') continue;
      if (j.expiresAt && new Date(j.expiresAt) <= now) continue;
      seen.add(jid);
      valid.push(j);
    }

    return valid;
  }, [jobs, rawSavedJobIds]);

  const savedJobIds = useMemo(
    () => savedJobs.map((j) => String(j.id || j._id)),
    [savedJobs]
  );

  // Toggle bookmark strictly per authenticated user (guest toggling stays ephemeral in memory only)
  const toggleSaveJob = async (jobId) => {
    const idStr = String(jobId || '');
    if (!idStr) return;

    const currentlySaved = rawSavedJobIds.includes(idStr);
    const optimisticNext = currentlySaved
      ? rawSavedJobIds.filter((id) => id !== idStr)
      : [...new Set([...rawSavedJobIds, idStr])];

    setRawSavedJobIds(optimisticNext);

    if (isAuthenticated && currentUserId) {
      try {
        const res = await authAPI.toggleSavedJob(idStr);
        if (res.data?.success && Array.isArray(res.data.savedJobs)) {
          const authoritativeIds = Array.from(
            new Set(res.data.savedJobs.map(String).filter(Boolean))
          );
          setRawSavedJobIds(authoritativeIds);
        }
      } catch {
        // Revert optimistic update if backend rejected bookmark toggle
        setRawSavedJobIds(rawSavedJobIds);
      }
    }
  };

  const isJobSaved = (jobId) => savedJobIds.includes(String(jobId || ''));

  // Apply to Job (Internal application to MongoDB Atlas)
  const applyToJob = async ({ jobId, student, coverNote }) => {
    const job = jobs.find((j) => String(j.id || j._id) === String(jobId));
    if (!job) throw new Error('Job not found');

    const alreadyApplied = applications.some(
      (a) =>
        String(a.jobId?._id || a.jobId?.id || a.jobId) === String(jobId) &&
        (String(a.studentId?._id || a.studentId) === String(student.id) ||
          (student.email && a.studentEmail === student.email))
    );
    if (alreadyApplied) {
      return { success: false, message: 'You have already submitted an application for this vacancy.' };
    }

    try {
      const res = await applicationsAPI.apply(jobId, coverNote);
      if (res.data?.success && res.data.application) {
        const app = {
          ...res.data.application,
          id: res.data.application._id || res.data.application.id,
        };
        setApplications((prev) => [app, ...prev]);
        setJobs((prev) =>
          prev.map((j) =>
            String(j.id || j._id) === String(jobId)
              ? { ...j, applicantCount: (j.applicantCount || 0) + 1 }
              : j
          )
        );
        refreshCategoryStats();
        refreshApplications();
        return { success: true, application: app };
      }
      return { success: false, message: res.data?.message || 'Failed to submit application to database.' };
    } catch (apiErr) {
      const errorMsg =
        apiErr.response?.data?.message ||
        apiErr.message ||
        'Unable to record application in database. Please try again.';
      return { success: false, message: errorMsg };
    }
  };

  const hasApplied = (jobId, studentId, studentEmail) => {
    if (!studentId && !studentEmail) return false;
    return applications.some(
      (a) =>
        String(a.jobId?._id || a.jobId?.id || a.jobId) === String(jobId) &&
        (String(a.studentId?._id || a.studentId) === String(studentId) ||
          (studentEmail && a.studentEmail === studentEmail))
    );
  };

  // Employer Job Posting
  const postNewJob = async (jobData) => {
    try {
      const res = await jobsAPI.createJob(jobData);
      if (res.data?.success && res.data.job) {
        const liveJob = {
          ...res.data.job,
          id: res.data.job._id || res.data.job.id,
          companyId: res.data.job.companyId?._id || res.data.job.companyId || res.data.job.companyId?.id,
        };
        setJobs((prev) => [liveJob, ...prev]);
        refreshCategoryStats();
        return liveJob;
      }
      throw new Error(res.data?.message || 'Database rejected vacancy save.');
    } catch (apiErr) {
      const msg =
        apiErr.response?.data?.message ||
        apiErr.message ||
        'Failed to save vacancy to database. Please check all fields.';
      throw new Error(msg);
    }
  };

  const updateJobStatus = async (jobId, newStatus) => {
    try {
      await jobsAPI.updateJob(jobId, { status: newStatus });
      setJobs((prev) =>
        prev.map((j) => (String(j.id || j._id) === String(jobId) ? { ...j, status: newStatus } : j))
      );
      refreshCategoryStats();
    } catch (err) {
      console.error('Failed to update job status in database:', err);
    }
  };

  const deleteJob = async (jobId) => {
    try {
      await jobsAPI.deleteJob(jobId);
      setJobs((prev) => prev.filter((j) => String(j.id || j._id) !== String(jobId)));
      refreshCategoryStats();
    } catch (apiErr) {
      const msg =
        apiErr.response?.data?.message ||
        apiErr.message ||
        'Failed to delete vacancy from database.';
      throw new Error(msg);
    }
  };

  const editJob = async (jobId, updatedData) => {
    try {
      const res = await jobsAPI.updateJob(jobId, updatedData);
      if (res.data?.success && res.data.job) {
        const updated = {
          ...res.data.job,
          id: res.data.job._id || res.data.job.id,
          companyId: res.data.job.companyId?._id || res.data.job.companyId || res.data.job.companyId?.id,
        };
        setJobs((prev) =>
          prev.map((j) => (String(j.id || j._id) === String(jobId) ? updated : j))
        );
        refreshCategoryStats();
        return updated;
      }
      throw new Error(res.data?.message || 'Failed to update vacancy in database.');
    } catch (apiErr) {
      const msg =
        apiErr.response?.data?.message ||
        apiErr.message ||
        'Failed to update vacancy in database.';
      throw new Error(msg);
    }
  };

  const adminApproveJob = async (jobId) => {
    try {
      await adminAPI.moderateJob(jobId, 'Published');
      setJobs((prev) =>
        prev.map((j) => (String(j.id || j._id) === String(jobId) ? { ...j, status: 'Published' } : j))
      );
      refreshCategoryStats();
    } catch (err) {
      console.error('Failed to approve job in database:', err);
    }
  };

  const adminRejectJob = async (jobId) => {
    try {
      await adminAPI.moderateJob(jobId, 'Rejected');
      setJobs((prev) =>
        prev.map((j) => (String(j.id || j._id) === String(jobId) ? { ...j, status: 'Rejected' } : j))
      );
      refreshCategoryStats();
    } catch (err) {
      console.error('Failed to reject job in database:', err);
    }
  };

  const adminToggleFeature = async (jobId) => {
    const target = jobs.find((j) => String(j.id || j._id) === String(jobId));
    if (!target) return;
    const nextFeatured = !target.isFeatured;
    setJobs((prev) =>
      prev.map((j) => (String(j.id || j._id) === String(jobId) ? { ...j, isFeatured: nextFeatured } : j))
    );
    try {
      await jobsAPI.updateJob(jobId, { isFeatured: nextFeatured });
    } catch (err) {
      console.error('Failed to persist featured flag in database:', err);
      setJobs((prev) =>
        prev.map((j) => (String(j.id || j._id) === String(jobId) ? { ...j, isFeatured: target.isFeatured } : j))
      );
    }
  };

  const adminVerifyCompany = async (companyId, isVerified = true) => {
    try {
      await adminAPI.verifyCompany(companyId, isVerified);
    } catch {}

    setCompanies((prev) =>
      prev.map((c) =>
        String(c.id || c._id) === String(companyId)
          ? {
              ...c,
              isVerified,
              verifiedAt: isVerified ? new Date().toISOString() : null,
            }
          : c
      )
    );
  };

  const updateApplicationStatus = async (appId, newStatus, note = '') => {
    try {
      await applicationsAPI.updateStatus(appId, newStatus, note);
    } catch {}

    setApplications((prev) =>
      prev.map((app) => {
        if (String(app.id || app._id) === String(appId)) {
          const historyEntry = {
            status: newStatus,
            date: new Date().toISOString(),
            note: note || `Status changed to ${newStatus}`,
          };
          return {
            ...app,
            status: newStatus,
            statusHistory: [...(app.statusHistory || []), historyEntry],
          };
        }
        return app;
      })
    );
  };

  const trackApplyClick = async ({
    jobId,
    actionChannel = 'external_link',
    idempotencyKey,
    destinationUrl = '',
    keepalive = false,
  }) => {
    try {
      const payload = { actionChannel, idempotencyKey };
      if (destinationUrl) payload.destinationUrl = destinationUrl;
      const res = await jobsAPI.trackApplyClick(jobId, payload, { keepalive });
      if (res.data?.success) {
        const nextCount = res.data.applicantCount;
        if (typeof nextCount === 'number') {
          setJobs((prev) =>
            prev.map((j) =>
              String(j.id || j._id) === String(jobId) ? { ...j, applicantCount: nextCount } : j
            )
          );
        }
        if (res.data.click && user?.role === 'student' && !res.data.idempotent) {
          const c = res.data.click;
          const normalizedClick = {
            ...c,
            id: c.id || c._id,
            jobId: c.jobId?._id || c.jobId?.id || c.jobId,
          };
          setApplyClicks((prev) => {
            if (prev.some((existing) => String(existing.id) === String(normalizedClick.id))) {
              return prev;
            }
            return [normalizedClick, ...prev];
          });
        }
        refreshCategoryStats();
        return {
          success: true,
          redirectUrl: res.data.redirectUrl,
          applicantCount: nextCount,
          idempotent: Boolean(res.data.idempotent),
          click: res.data.click,
        };
      }
      return {
        success: false,
        message: res.data?.message || 'Unable to record Apply Now click. Please retry.',
      };
    } catch (apiErr) {
      return {
        success: false,
        message:
          apiErr.response?.data?.message ||
          apiErr.message ||
          'Unable to reach server to record Apply Now click. Please retry.',
      };
    }
  };

  const getJobById = (id) => jobs.find((j) => String(j.id || j._id) === String(id));
  const getCompanyById = (id) => companies.find((c) => String(c.id || c._id) === String(id));

  return (
    <JobContext.Provider
      value={{
        jobs,
        companies,
        categories: initialCategories,
        cities: initialCities,
        domains: initialDomains,
        applications,
        applyClicks,
        savedJobIds,
        savedJobs,
        toggleSaveJob,
        isJobSaved,
        applyToJob,
        trackApplyClick,
        hasApplied,
        postNewJob,
        updateJobStatus,
        deleteJob,
        editJob,
        adminApproveJob,
        adminRejectJob,
        adminToggleFeature,
        adminVerifyCompany,
        updateApplicationStatus,
        getJobById,
        getCompanyById,
        categoryStats,
        categoryStatsLoading,
        jobsLoading,
        refreshCategoryStats,
        refreshApplications,
        refreshApplyClicks,
      }}
    >
      {children}
    </JobContext.Provider>
  );
}

export function useJobs() {
  const context = useContext(JobContext);
  if (!context) {
    throw new Error('useJobs must be used within a JobProvider');
  }
  return context;
}
