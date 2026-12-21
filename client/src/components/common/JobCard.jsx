import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useJobs } from '../../context/JobContext';
import { useAuth } from '../../context/AuthContext';
import VerifiedBadge from './VerifiedBadge';
import { formatStipend } from '../../utils/helpers';
import { Bookmark, MapPin, Clock, Sparkles, Briefcase, CheckCircle } from 'lucide-react';

export default function JobCard({ job }) {
  const { isJobSaved, toggleSaveJob, getCompanyById, hasApplied } = useJobs();
  const { user } = useAuth();
  const navigate = useNavigate();

  const company = getCompanyById(job.companyId) || {
    name: 'Premier CA Firm',
    isVerified: true,
    city: job.city,
    initials: 'CA',
  };

  const isSaved = isJobSaved(job.id);
  const alreadyApplied = hasApplied(job.id, user?.id, user?.email);

  const handleBookmark = (e) => {
    e.preventDefault();
    e.stopPropagation();
    toggleSaveJob(job.id);
  };

  const getCategoryBadgeClass = (category) => {
    switch (category) {
      case 'articleship':
        return 'bg-[#EEF4F8] text-[#102A43] border-[#D9E2EC]';
      case 'industrial-training':
        return 'bg-[#EEF4F8] text-[#176B87] border-[#176B87]/25';
      case 'ca-jobs':
        return 'bg-[#FBF6EA] text-[#7A5B14] border-[#D6B25E]/40';
      default:
        return 'bg-[#F7F8FA] text-[#52616B] border-[#D9E2EC]';
    }
  };

  return (
    <div
      onClick={() => navigate(`/jobs/${job.id}`)}
      className="group relative bg-white border border-[#D9E2EC] rounded-xl p-5 hover:border-[#176B87] hover:shadow-md transition-all duration-200 cursor-pointer flex flex-col justify-between"
    >
      <div>
        {/* Top Badges & Bookmark */}
        <div className="flex items-center justify-between gap-2 mb-3">
          <div className="flex items-center flex-wrap gap-2">
            {job.isFeatured && (
              <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-[#7A5B14] bg-[#FBF6EA] px-2.5 py-0.5 rounded-md border border-[#D6B25E]/45">
                <Sparkles className="w-3 h-3 text-[#9A7422]" />
                Featured
              </span>
            )}
            <span
              className={`text-xs font-semibold px-2.5 py-0.5 rounded-md border ${getCategoryBadgeClass(
                job.category
              )}`}
            >
              {job.categoryName ||
                (job.category === 'articleship'
                  ? 'Articleship'
                  : job.category === 'industrial-training'
                  ? 'Industrial Training'
                  : 'CA Job')}
            </span>
          </div>

          <button
            onClick={handleBookmark}
            title={isSaved ? 'Remove from saved' : 'Save opportunity'}
            className="p-1.5 rounded-lg text-[#52616B] hover:text-[#176B87] hover:bg-[#EEF4F8] transition-colors"
          >
            <Bookmark className={`w-4 h-4 ${isSaved ? 'fill-[#176B87] text-[#176B87]' : ''}`} />
          </button>
        </div>

        {/* Company Avatar & Role Title */}
        <div className="flex items-start gap-3.5 mb-3">
          <div className="w-12 h-12 rounded-lg bg-[#F7F8FA] border border-[#D9E2EC] flex items-center justify-center font-bold text-sm text-[#102A43] shrink-0 overflow-hidden">
            {company.logo ? (
              <img
                src={company.logo}
                alt={company.name}
                className="w-full h-full object-cover"
                onError={(e) => {
                  e.target.style.display = 'none';
                  e.target.nextSibling.style.display = 'block';
                }}
              />
            ) : null}
            <span className={company.logo ? 'hidden' : 'block'}>
              {job.companyName
                ? job.companyName.substring(0, 2).toUpperCase()
                : company.initials || company.name?.substring(0, 2).toUpperCase() || 'CA'}
            </span>
          </div>

          <div className="flex-1 min-w-0">
            <h3 className="text-base font-bold text-[#102A43] group-hover:text-[#176B87] transition-colors leading-snug line-clamp-2">
              {job.title}
            </h3>
            <div className="flex items-center flex-wrap gap-1.5 mt-1">
              <span className="text-sm font-semibold text-[#52616B] truncate">
                {job.companyName || company.name}
              </span>
              {company.isVerified && <VerifiedBadge size="sm" showText={false} />}
            </div>
            {(job.isAdminVerified || job.postedByRole === 'admin') && (
              <div className="mt-1.5">
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#166534] bg-[#F0FDF4] px-2 py-0.5 rounded-md border border-[#BBF7D0]">
                  <CheckCircle className="w-3 h-3 text-[#166534] shrink-0" />
                  <span>Verified by CA Dwar Admin</span>
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Tags: City, Work Mode, Domain */}
        <div className="flex flex-wrap items-center gap-y-1.5 gap-x-3 text-xs text-[#52616B] mb-3.5">
          <span className="flex items-center gap-1 font-medium">
            <MapPin className="w-3.5 h-3.5 text-[#176B87]" />
            {job.city} · {job.workMode}
          </span>
          <span className="flex items-center gap-1 bg-[#F7F8FA] border border-[#D9E2EC] px-2 py-0.5 rounded text-[#102A43] font-medium">
            <Briefcase className="w-3 h-3 text-[#176B87]" />
            {job.domain}
          </span>
        </div>

        {/* Eligibility line */}
        <p className="text-xs text-[#52616B] line-clamp-1 mb-3">
          <strong className="text-[#102A43] font-medium">Eligibility:</strong>{' '}
          {job.category === 'industrial-training'
            ? 'CA Finalist with min 12 months of completed articleship'
            : job.eligibility || 'Eligible CA Candidate'}
        </p>
      </div>

      {/* Footer Info: Stipend, Posted time, Application state */}
      <div className="pt-3 border-t border-[#D9E2EC] flex items-center justify-between gap-2 mt-auto">
        <div className="flex flex-col">
          <span className="text-sm font-extrabold text-[#102A43]">
            {formatStipend(job)}
          </span>
          <span className="text-[11px] text-[#52616B] flex items-center gap-1">
            <Clock className="w-3 h-3" /> {job.postedTime || 'Recently'} · {job.applicantCount || 0} apply clicks
          </span>
        </div>

        {alreadyApplied ? (
          <span className="px-3 py-1 bg-[#F0FDF4] text-[#166534] text-xs font-bold rounded-lg border border-[#BBF7D0]">
            Applied ✓
          </span>
        ) : (
          <span className="text-xs font-semibold text-[#176B87] group-hover:underline">
            View Details &rarr;
          </span>
        )}
      </div>
    </div>
  );
}
