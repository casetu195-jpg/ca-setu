import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useJobs } from '../context/JobContext';
import { getStatusBadgeClass, formatDate, formatDestinationTypeLabel } from '../utils/helpers';
import { FileText, ArrowRight, CheckCircle2, ExternalLink, Clock } from 'lucide-react';

export default function StudentApplications() {
  const { user } = useAuth();
  const { applications, applyClicks, getJobById, getCompanyById } = useJobs();

  const myApps = applications.filter((a) => {
    const appStudentId = a.studentId?._id || a.studentId?.id || a.studentId;
    return (
      (appStudentId && user?.id && String(appStudentId) === String(user.id)) ||
      (a.studentEmail && user?.email && a.studentEmail.toLowerCase() === user.email.toLowerCase())
    );
  });

  const myClicks = (applyClicks || []).slice().sort(
    (a, b) => new Date(b.clickedAt || b.createdAt || 0) - new Date(a.clickedAt || a.createdAt || 0)
  );

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <div className="pb-6 border-b border-[#D9E2EC]">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#176B87]">
          <FileText className="w-4 h-4" />
          <span>Application &amp; Apply Activity Tracker</span>
        </div>
        <h1 className="text-2xl font-extrabold text-[#102A43] mt-1">
          My CA Dwar Applications &amp; Apply History
        </h1>
        <p className="text-sm text-slate-600">
          View opportunities you opened via Apply Now alongside direct CA Dwar portal submissions.
        </p>
      </div>

      {/* Section 1: Tracked External / Email Apply Now Clicks */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-bold text-[#102A43] flex items-center gap-2">
              <ExternalLink className="w-5 h-5 text-[#176B87]" />
              <span>Apply Now Clicks — Redirected via CA Dwar ({myClicks.length})</span>
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Records external employer portals, Google Forms, LinkedIn links, and recruiter emails opened through CA Dwar. Final submission happens on the employer&apos;s destination.
            </p>
          </div>
        </div>

        {myClicks.length === 0 ? (
          <div className="bg-white border border-[#D9E2EC] rounded-2xl p-8 text-center space-y-3">
            <ExternalLink className="w-10 h-10 text-slate-300 mx-auto" />
            <h3 className="text-base font-bold text-[#102A43]">No external Apply Now clicks recorded yet</h3>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              Whenever you click Apply Now on a vacancy while signed in, it will appear here with its destination and timestamp.
            </p>
            <Link
              to="/jobs"
              className="inline-block px-5 py-2.5 bg-[#102A43] text-white text-xs font-bold rounded-xl"
            >
              Browse Vacancies
            </Link>
          </div>
        ) : (
          <div className="space-y-3">
            {myClicks.map((click) => {
              const job = click.job || getJobById(click.jobId);
              const jobIdStr = String(job?.id || job?._id || click.jobId || '');
              const compName = click.companyNameSnapshot || job?.companyName || 'Hiring Firm';
              return (
                <div
                  key={click.id || click._id}
                  className="bg-white border border-[#D9E2EC] rounded-2xl p-5 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:border-[#176B87] transition-colors"
                >
                  <div className="space-y-1">
                    <div className="flex items-center flex-wrap gap-2 text-xs text-slate-500">
                      <span className="font-bold text-slate-800">{compName}</span>
                      {job?.city && (
                        <>
                          <span>·</span>
                          <span>{job.city} {job.workMode ? `(${job.workMode})` : ''}</span>
                        </>
                      )}
                      <span>·</span>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5 text-slate-400" />
                        {formatDate(click.clickedAt || click.createdAt)}
                      </span>
                    </div>
                    <h3 className="text-base font-bold text-[#102A43]">
                      {click.jobTitleSnapshot || job?.title || 'CA Vacancy'}
                    </h3>
                    <p className="text-xs text-slate-600">
                      Destination Opened: <strong>{formatDestinationTypeLabel(click.destinationType)}</strong>
                    </p>
                  </div>

                  <div className="flex items-center flex-wrap gap-2.5 shrink-0">
                    <span className="text-xs font-bold px-3 py-1 rounded-full border bg-[#EEF4F8] text-[#176B87] border-[#176B87]/25">
                      Redirected via CA Dwar
                    </span>
                    {jobIdStr && (
                      <Link
                        to={`/jobs/${jobIdStr}`}
                        className="text-xs font-bold text-[#176B87] hover:underline flex items-center gap-1"
                      >
                        <span>View Job</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Section 2: Direct Portal Applications */}
      <section className="space-y-4">
        <div>
          <h2 className="text-lg font-bold text-[#102A43] flex items-center gap-2">
            <FileText className="w-5 h-5 text-[#102A43]" />
            <span>Direct CA Dwar Portal Applications ({myApps.length})</span>
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Applications submitted directly inside CA Dwar for employer-hosted listings.
          </p>
        </div>

      {myApps.length === 0 ? (
        <div className="bg-white border border-[#D9E2EC] rounded-2xl p-8 text-center space-y-3">
          <FileText className="w-10 h-10 text-slate-300 mx-auto" />
          <h3 className="text-base font-bold text-[#102A43]">No direct portal applications yet</h3>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            Listings accepting applications directly inside CA Dwar will show employer review stages here.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {myApps.map((app) => {
            const job = app.job || getJobById(app.jobId);
            const comp = job ? getCompanyById(job.companyId) : null;
            return (
              <div
                key={app.id}
                className="bg-white border border-[#D9E2EC] rounded-2xl p-5 sm:p-6 shadow-2xs space-y-4 hover:border-[#176B87] transition-colors"
              >
                {/* Header row */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-slate-800">
                        {comp?.name || job?.companyName || 'Verified CA Firm'}
                      </span>
                      <span className="text-xs text-slate-400">·</span>
                      <span className="text-xs text-slate-500">
                        {job?.city} ({job?.workMode})
                      </span>
                    </div>

                    <h3 className="text-lg font-bold text-[#102A43]">
                      {job?.title || 'CA Trainee Vacancy'}
                    </h3>
                  </div>

                  <div className="flex items-center gap-3">
                    <span
                      className={`text-xs font-bold px-3 py-1 rounded-full border ${getStatusBadgeClass(
                        app.status
                      )}`}
                    >
                      {app.status}
                    </span>
                    {job && (
                      <Link
                        to={`/jobs/${job.id || job._id}`}
                        className="text-xs font-bold text-[#176B87] hover:underline flex items-center gap-1"
                      >
                        <span>View Job</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    )}
                  </div>
                </div>

                {/* Cover note snapshot if provided */}
                {app.coverNote && (
                  <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 text-xs text-slate-600">
                    <strong className="text-slate-800">Note Submitted:</strong> "{app.coverNote}"
                  </div>
                )}

                {/* Audit Trail / Timeline */}
                <div className="pt-3 border-t border-slate-100">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block mb-2">
                    Application History:
                  </span>
                  <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600">
                    {(app.statusHistory || [
                      { status: app.status, date: app.appliedDate, note: 'Status recorded' },
                    ]).map((h, i) => (
                      <div key={i} className="flex items-center gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5 text-[#16805C]" />
                        <span className="font-semibold text-slate-800">{h.status}</span>
                        <span className="text-slate-400">({formatDate(h.date)})</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
      </section>
    </div>
  );
}
