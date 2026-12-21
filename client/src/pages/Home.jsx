import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useJobs } from '../context/JobContext';
import SearchBar from '../components/common/SearchBar';
import JobCard from '../components/common/JobCard';
import VerifiedBadge from '../components/common/VerifiedBadge';
import FounderPortrait from '../components/common/FounderPortrait';
import SEO from '../components/common/SEO';
import {
  GraduationCap,
  Briefcase,
  TrendingUp,
  ShieldCheck,
  CheckCircle2,
  Users,
  ArrowRight,
  Send,
  Quote,
} from 'lucide-react';

export default function Home() {
  const { jobs, companies, categoryStats, categoryStatsLoading } = useJobs();
  const navigate = useNavigate();

  const articleshipStats = categoryStats?.articleship || { activeOpenings: 0, applicationsSubmitted: 0 };
  const industrialStats = categoryStats?.['industrial-training'] || { activeOpenings: 0, applicationsSubmitted: 0 };
  const caJobsStats = categoryStats?.['ca-jobs'] || { activeOpenings: 0, applicationsSubmitted: 0 };

  // Dynamically calculate total active openings from database category stats
  const totalLiveOpenings =
    (articleshipStats.activeOpenings || 0) +
    (industrialStats.activeOpenings || 0) +
    (caJobsStats.activeOpenings || 0);

  // Featured jobs (up to 6)
  const featuredJobs = jobs
    .filter((j) => j.isFeatured && j.status === 'Published')
    .slice(0, 6);

  // Verified companies showcase
  const verifiedCompanies = companies.filter((c) => c.isVerified).slice(0, 6);

  return (
    <div className="space-y-12 sm:space-y-16 pb-12">
      <SEO
        title="CA Dwar | CA Articleship, Industrial Training & Jobs"
        description="Explore CA Articleship, Industrial Training and CA job opportunities across India on CA Dwar. Discover openings and connect with recruiters."
        canonicalPath="/"
      />

      {/* 1. Hero & Search Section */}
      <section className="relative pt-8 sm:pt-12 pb-6 px-4 sm:px-6 lg:px-8 bg-white border-b border-[#D9E2EC]">
        <div className="max-w-7xl mx-auto space-y-6 sm:space-y-8">
          {/* Main Headline & Short Description */}
          <div className="text-center max-w-3xl mx-auto space-y-3">
            <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-[#F7F8FA] border border-[#D9E2EC] text-[#102A43] text-xs font-semibold uppercase tracking-wider">
              <span className="w-1.5 h-1.5 rounded-full bg-[#D6B25E]" aria-hidden="true" />
              <span>CA Dwar · Verified CA Career Gateway</span>
            </div>

            <h1 className="text-3xl sm:text-5xl font-extrabold text-[#102A43] tracking-tight leading-tight">
              Chartered Accountancy <span className="text-[#176B87]">Career Opportunities</span>
            </h1>

            <p className="text-sm sm:text-base text-[#52616B] max-w-xl mx-auto leading-relaxed">
              Search verified opportunities across India, filter by what matters to a CA student, and apply with confidence.
            </p>
          </div>

          {/* Search Bar and City Selection */}
          <div className="max-w-4xl mx-auto">
            <SearchBar />

            {/* Quick Searches Tags */}
            <div className="pt-3.5 flex flex-wrap items-center justify-center gap-2 text-xs text-[#52616B]">
              <span className="font-semibold text-[#102A43]">Quick Searches:</span>
              <Link
                to="/industrial-training?domain=private-equity"
                className="px-2.5 py-1 rounded-md bg-[#F7F8FA] border border-[#D9E2EC] hover:border-[#176B87] hover:text-[#176B87] transition-colors"
              >
                Private Equity Industrial
              </Link>
              <Link
                to="/industrial-training?domain=investment-banking"
                className="px-2.5 py-1 rounded-md bg-[#F7F8FA] border border-[#D9E2EC] hover:border-[#176B87] hover:text-[#176B87] transition-colors"
              >
                Investment Banking
              </Link>
              <Link
                to="/articleship?domain=statutory-audit"
                className="px-2.5 py-1 rounded-md bg-[#F7F8FA] border border-[#D9E2EC] hover:border-[#176B87] hover:text-[#176B87] transition-colors"
              >
                Statutory Audit
              </Link>
              <Link
                to="/articleship?city=mumbai"
                className="px-2.5 py-1 rounded-md bg-[#F7F8FA] border border-[#D9E2EC] hover:border-[#176B87] hover:text-[#176B87] transition-colors"
              >
                Articleship Mumbai
              </Link>
            </div>
          </div>

          {/* Trust and Platform Statistics Section */}
          <div className="max-w-4xl mx-auto bg-[#F7F8FA] border border-[#D9E2EC] rounded-xl p-4 sm:p-5">
            <div className="flex items-center justify-between gap-2 mb-3.5">
              <div className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-[#176B87]" aria-hidden="true" />
                <span className="text-xs font-bold text-[#102A43] tracking-wider uppercase">
                  Trusted by CA students across India
                </span>
              </div>
              <span className="hidden sm:inline text-[11px] font-medium text-[#52616B]">
                Verified Fraternity Network
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2 sm:gap-4">
              {/* Stat 1: 1,000+ CA Students Joined */}
              <div className="bg-white border border-[#D9E2EC] rounded-lg p-3 sm:p-4 text-center flex flex-col items-center justify-center">
                <div className="w-8 h-8 rounded-lg bg-[#EEF4F8] text-[#176B87] flex items-center justify-center mb-1.5">
                  <Users className="w-4 h-4" />
                </div>
                <div className="text-lg sm:text-2xl font-extrabold text-[#102A43] tracking-tight">
                  1,000+
                </div>
                <div className="text-[11px] sm:text-xs text-[#52616B] font-medium leading-tight mt-0.5">
                  CA students joined
                </div>
              </div>

              {/* Stat 2: 3,000+ Applications Submitted */}
              <div className="bg-white border border-[#D9E2EC] rounded-lg p-3 sm:p-4 text-center flex flex-col items-center justify-center">
                <div className="w-8 h-8 rounded-lg bg-[#FBF6EA] text-[#9A7422] flex items-center justify-center mb-1.5 border border-[#D6B25E]/35">
                  <Send className="w-4 h-4" />
                </div>
                <div className="text-lg sm:text-2xl font-extrabold text-[#102A43] tracking-tight">
                  3,000+
                </div>
                <div className="text-[11px] sm:text-xs text-[#52616B] font-medium leading-tight mt-0.5">
                  Applications submitted
                </div>
              </div>

              {/* Stat 3: Live Openings (Dynamic from Database) */}
              <div className="bg-white border border-[#D9E2EC] rounded-lg p-3 sm:p-4 text-center flex flex-col items-center justify-center">
                <div className="w-8 h-8 rounded-lg bg-[#EEF4F8] text-[#102A43] flex items-center justify-center mb-1.5">
                  <Briefcase className="w-4 h-4" />
                </div>
                <div className="text-lg sm:text-2xl font-extrabold text-[#176B87] tracking-tight">
                  {categoryStatsLoading ? (
                    <span className="inline-block w-10 h-6 bg-slate-200 animate-pulse rounded" />
                  ) : (
                    totalLiveOpenings
                  )}
                </div>
                <div className="text-[11px] sm:text-xs text-[#52616B] font-medium leading-tight mt-0.5">
                  Live openings verified
                </div>
              </div>
            </div>
          </div>

          {/* Three Opportunity Category Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 sm:gap-6 pt-1">
            {/* Card 1: CA Articleship */}
            <div
              onClick={() => navigate('/articleship')}
              className="group bg-white border border-[#D9E2EC] border-t-[3px] border-t-[#102A43] rounded-xl p-6 hover:border-[#176B87] hover:shadow-md transition-all duration-200 cursor-pointer flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-4">
                  <div className="w-11 h-11 rounded-lg bg-[#F7F8FA] text-[#102A43] border border-[#D9E2EC] flex items-center justify-center">
                    <GraduationCap className="w-5 h-5 text-[#176B87]" />
                  </div>
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-[#102A43] bg-[#EEF4F8] px-2.5 py-1 rounded-md border border-[#D9E2EC]">
                    For CA Intermediate Students
                  </span>
                </div>

                <h2 className="text-xl font-extrabold text-[#102A43] group-hover:text-[#176B87] transition-colors">
                  CA Articleship
                </h2>
                <p className="text-xs text-[#52616B] mt-1 leading-relaxed">
                  Mandatory ICAI practical training in Audit, Taxation &amp; Advisory.
                </p>

                <div className="bg-[#F7F8FA] border border-[#D9E2EC] rounded-lg p-3.5 my-5 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-1.5 font-semibold text-[#52616B]">
                      <Briefcase className="w-3.5 h-3.5 text-[#176B87]" />
                      <span>Active Openings:</span>
                    </div>
                    <span className="font-extrabold text-base text-[#102A43]">
                      {categoryStatsLoading ? (
                        <span className="inline-block w-8 h-4 bg-slate-200 animate-pulse rounded" />
                      ) : (
                        articleshipStats.activeOpenings
                      )}
                    </span>
                  </div>
                  <div className="h-px bg-[#D9E2EC]" />
                  <div className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-1.5 font-semibold text-[#52616B]">
                      <Users className="w-3.5 h-3.5 text-[#52616B]" />
                      <span>Apply Clicks &amp; Applications:</span>
                    </div>
                    <span className="font-extrabold text-base text-[#176B87]">
                      {categoryStatsLoading ? (
                        <span className="inline-block w-8 h-4 bg-slate-200 animate-pulse rounded" />
                      ) : (
                        articleshipStats.applicationsSubmitted
                      )}
                    </span>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  navigate('/articleship');
                }}
                className="w-full py-2.5 bg-[#102A43] hover:bg-[#176B87] text-white font-semibold text-xs rounded-lg transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <span>Explore Articleship</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
              </button>
            </div>

            {/* Card 2: CA Industrial Training */}
            <div
              onClick={() => navigate('/industrial-training')}
              className="group bg-white border border-[#D9E2EC] border-t-[3px] border-t-[#176B87] rounded-xl p-6 hover:border-[#176B87] hover:shadow-md transition-all duration-200 cursor-pointer flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-4">
                  <div className="w-11 h-11 rounded-lg bg-[#F7F8FA] text-[#176B87] border border-[#D9E2EC] flex items-center justify-center">
                    <TrendingUp className="w-5 h-5 text-[#176B87]" />
                  </div>
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-[#176B87] bg-[#EEF4F8] px-2.5 py-1 rounded-md border border-[#D9E2EC]">
                    For Eligible CA Final Students
                  </span>
                </div>

                <h2 className="text-xl font-extrabold text-[#102A43] group-hover:text-[#176B87] transition-colors">
                  CA Industrial Training
                </h2>
                <p className="text-xs text-[#52616B] mt-1 leading-relaxed">
                  Corporate training in Treasury, FP&amp;A, Investment Banking &amp; Advisory.
                </p>

                <div className="bg-[#F7F8FA] border border-[#D9E2EC] rounded-lg p-3.5 my-5 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-1.5 font-semibold text-[#52616B]">
                      <Briefcase className="w-3.5 h-3.5 text-[#176B87]" />
                      <span>Active Openings:</span>
                    </div>
                    <span className="font-extrabold text-base text-[#102A43]">
                      {categoryStatsLoading ? (
                        <span className="inline-block w-8 h-4 bg-slate-200 animate-pulse rounded" />
                      ) : (
                        industrialStats.activeOpenings
                      )}
                    </span>
                  </div>
                  <div className="h-px bg-[#D9E2EC]" />
                  <div className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-1.5 font-semibold text-[#52616B]">
                      <Users className="w-3.5 h-3.5 text-[#52616B]" />
                      <span>Apply Clicks &amp; Applications:</span>
                    </div>
                    <span className="font-extrabold text-base text-[#176B87]">
                      {categoryStatsLoading ? (
                        <span className="inline-block w-8 h-4 bg-slate-200 animate-pulse rounded" />
                      ) : (
                        industrialStats.applicationsSubmitted
                      )}
                    </span>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  navigate('/industrial-training');
                }}
                className="w-full py-2.5 bg-[#102A43] hover:bg-[#176B87] text-white font-semibold text-xs rounded-lg transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <span>Explore Industrial Training</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
              </button>
            </div>

            {/* Card 3: CA Qualified Jobs */}
            <div
              onClick={() => navigate('/ca-jobs')}
              className="group bg-white border border-[#D9E2EC] border-t-[3px] border-t-[#D6B25E] rounded-xl p-6 hover:border-[#176B87] hover:shadow-md transition-all duration-200 cursor-pointer flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-4">
                  <div className="w-11 h-11 rounded-lg bg-[#FBF6EA] text-[#9A7422] border border-[#D6B25E]/35 flex items-center justify-center">
                    <Briefcase className="w-5 h-5 text-[#9A7422]" />
                  </div>
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-[#7A5B14] bg-[#FBF6EA] px-2.5 py-1 rounded-md border border-[#D6B25E]/40">
                    For Qualified Chartered Accountants
                  </span>
                </div>

                <h2 className="text-xl font-extrabold text-[#102A43] group-hover:text-[#176B87] transition-colors">
                  CA Qualified Jobs
                </h2>
                <p className="text-xs text-[#52616B] mt-1 leading-relaxed">
                  Full-time professional careers in Assurance, Taxation, Advisory &amp; CFO office.
                </p>

                <div className="bg-[#F7F8FA] border border-[#D9E2EC] rounded-lg p-3.5 my-5 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-1.5 font-semibold text-[#52616B]">
                      <Briefcase className="w-3.5 h-3.5 text-[#176B87]" />
                      <span>Active Openings:</span>
                    </div>
                    <span className="font-extrabold text-base text-[#102A43]">
                      {categoryStatsLoading ? (
                        <span className="inline-block w-8 h-4 bg-slate-200 animate-pulse rounded" />
                      ) : (
                        caJobsStats.activeOpenings
                      )}
                    </span>
                  </div>
                  <div className="h-px bg-[#D9E2EC]" />
                  <div className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-1.5 font-semibold text-[#52616B]">
                      <Users className="w-3.5 h-3.5 text-[#52616B]" />
                      <span>Apply Clicks &amp; Applications:</span>
                    </div>
                    <span className="font-extrabold text-base text-[#176B87]">
                      {categoryStatsLoading ? (
                        <span className="inline-block w-8 h-4 bg-slate-200 animate-pulse rounded" />
                      ) : (
                        caJobsStats.applicationsSubmitted
                      )}
                    </span>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  navigate('/ca-jobs');
                }}
                className="w-full py-2.5 bg-[#102A43] hover:bg-[#176B87] text-white font-semibold text-xs rounded-lg transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <span>Explore CA Jobs</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Featured Opportunities Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
          <div>
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-[#D6B25E]" aria-hidden="true" />
              <h2 className="text-2xl font-bold text-[#102A43]">
                Featured Opportunities
              </h2>
            </div>
            <p className="text-sm text-[#52616B] mt-0.5">
              Verified openings from CA Dwar partner firms and leading organizations.
            </p>
          </div>

          <Link
            to="/jobs"
            className="text-sm font-semibold text-[#176B87] hover:text-[#102A43] hover:underline flex items-center gap-1"
          >
            View All Openings &rarr;
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {featuredJobs.map((job) => (
            <JobCard key={job.id} job={job} />
          ))}
        </div>
      </section>

      {/* 3. Value Proposition / Trust Features */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-[#102A43] rounded-2xl p-8 sm:p-10 text-white border border-[#176B87]/30">
          <div className="max-w-3xl mx-auto text-center space-y-3 mb-9">
            <span className="inline-block text-xs font-semibold uppercase tracking-wider text-[#D6B25E] bg-white/10 px-3 py-1 rounded-md border border-[#D6B25E]/30">
              The CA Dwar Advantage
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
              Why CA Aspirants &amp; Firms Choose CA Dwar
            </h2>
            <p className="text-sm sm:text-base text-slate-300">
              Generic job boards don&apos;t understand attempts, groups cleared, or ICAI training regulations. We built a dedicated gateway for the CA fraternity.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            <div className="bg-white/5 rounded-xl p-5 border border-white/10 space-y-2.5">
              <ShieldCheck className="w-6 h-6 text-[#D6B25E]" />
              <h4 className="font-bold text-base text-white">100% Verified Firms</h4>
              <p className="text-xs text-slate-300 leading-relaxed">
                Zero spam postings. Every CA firm is authenticated via their ICAI Firm Registration Number (FRN).
              </p>
            </div>

            <div className="bg-white/5 rounded-xl p-5 border border-white/10 space-y-2.5">
              <CheckCircle2 className="w-6 h-6 text-[#7CC4D9]" />
              <h4 className="font-bold text-base text-white">Transparent Stipends</h4>
              <p className="text-xs text-slate-300 leading-relaxed">
                No misleading salary tags. Clearly published stipends conforming to ICAI guidelines.
              </p>
            </div>

            <div className="bg-white/5 rounded-xl p-5 border border-white/10 space-y-2.5">
              <Users className="w-6 h-6 text-[#7CC4D9]" />
              <h4 className="font-bold text-base text-white">Dedicated CA Criteria</h4>
              <p className="text-xs text-slate-300 leading-relaxed">
                Filter vacancies by CA Inter / Final groups cleared, attempts, and specialized finance domains.
              </p>
            </div>

            <div className="bg-white/5 rounded-xl p-5 border border-white/10 space-y-2.5">
              <TrendingUp className="w-6 h-6 text-[#D6B25E]" />
              <h4 className="font-bold text-base text-white">Direct Application Channels</h4>
              <p className="text-xs text-slate-300 leading-relaxed">
                Connect directly through official application forms, direct recruiter emails, or 1-click profiles.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 4. Verified CA Firms & Companies Showcase */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-2xl font-bold text-[#102A43]">
              Hiring Partners on CA Dwar
            </h2>
            <p className="text-sm text-[#52616B] mt-0.5">
              Audit networks, corporate conglomerates, and investment banks.
            </p>
          </div>

          <Link
            to="/companies"
            className="text-sm font-semibold text-[#176B87] hover:text-[#102A43] hover:underline"
          >
            View All Companies &rarr;
          </Link>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
          {verifiedCompanies.map((c) => (
            <div
              key={c.id}
              onClick={() => navigate(`/companies/${c.id}`)}
              className="bg-white border border-[#D9E2EC] rounded-xl p-4 text-center hover:border-[#176B87] hover:shadow-xs transition-all cursor-pointer flex flex-col items-center justify-center space-y-2.5"
            >
              <div className="w-12 h-12 rounded-lg bg-[#F7F8FA] flex items-center justify-center text-sm font-extrabold text-[#102A43] overflow-hidden border border-[#D9E2EC]">
                {c.logo ? (
                  <img
                    src={c.logo}
                    alt={c.name}
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      e.target.style.display = 'none';
                      e.target.nextSibling.style.display = 'block';
                    }}
                  />
                ) : null}
                <span className={c.logo ? 'hidden' : 'block'}>
                  {c.initials || c.name.slice(0, 2).toUpperCase()}
                </span>
              </div>
              <div className="w-full">
                <h4 className="text-xs font-bold text-[#102A43] truncate">{c.name}</h4>
                <p className="text-[10px] text-[#52616B] mt-0.5">{c.city}</p>
              </div>
              <VerifiedBadge size="sm" showText={false} />
            </div>
          ))}
        </div>
      </section>

      {/* 5. Founder Story Spotlight on Homepage */}
      <section aria-labelledby="home-founder-story-heading" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-white border border-[#D9E2EC] rounded-2xl overflow-hidden shadow-xs">
          <div className="grid grid-cols-1 lg:grid-cols-12 items-center">
            {/* Deep Navy Studio Portrait Column */}
            <div className="lg:col-span-4 bg-[#102A43] p-6 sm:p-8 flex flex-col items-center justify-center border-b lg:border-b-0 lg:border-r border-[#176B87]/30">
              <div className="w-full max-w-[260px]">
                <FounderPortrait compact />
              </div>
            </div>

            {/* Founder Quote & Credentials Column */}
            <div className="lg:col-span-8 p-6 sm:p-8 lg:p-10 space-y-4">
              <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#176B87]">
                <span className="w-2 h-2 rounded-full bg-[#D6B25E]" aria-hidden="true" />
                <span>Founder Story</span>
              </div>

              <div className="space-y-2">
                <h2
                  id="home-founder-story-heading"
                  className="text-2xl sm:text-3xl font-extrabold text-[#102A43] tracking-tight leading-snug flex items-start gap-2.5"
                >
                  <Quote className="w-6 h-6 text-[#D6B25E] shrink-0 mt-1 hidden sm:block" />
                  <span>&ldquo;I Did Not Lack Skill. I Lacked Visibility.&rdquo;</span>
                </h2>
                <p className="text-xs sm:text-sm font-semibold text-[#176B87]">
                  Mohit Pandey &middot; Founder, CA Dwar &middot; Private Equity, Motilal Oswal Alternates
                </p>
              </div>

              <p className="text-sm text-[#52616B] leading-relaxed">
                After sitting through nearly 28 interviews to secure an articleship in Borivali and facing the same scattered maze for industrial training, I spoke with 100+ CA students and 45+ CA firms. The shortage was never of opportunities — it was of one reliable door to find them.
              </p>

              <div className="pt-2 flex flex-wrap items-center gap-3">
                <Link
                  to="/about"
                  className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#102A43] hover:bg-[#176B87] text-white text-xs sm:text-sm font-semibold rounded-lg transition-colors"
                >
                  <span>Read Full Founder Story</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <span className="text-xs font-medium text-[#52616B]">
                  Articleship &middot; Industrial Training &middot; CA Qualified Jobs
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 6. Bottom CTA for CA Firms & Employers */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-[#EEF4F8] border border-[#D9E2EC] rounded-xl p-6 sm:p-8 flex flex-col sm:flex-row items-center justify-between gap-6">
          <div className="space-y-1 text-center sm:text-left">
            <h3 className="text-xl font-bold text-[#102A43]">
              Are you a CA Firm Partner or Corporate Recruiter?
            </h3>
            <p className="text-sm text-[#52616B] max-w-xl">
              Post your articleship and industrial training vacancies directly to thousands of screened CA students across India.
            </p>
          </div>
          <Link
            to="/employer/post-job"
            className="px-6 py-3 bg-[#102A43] hover:bg-[#176B87] text-white text-sm font-semibold rounded-lg transition-colors shrink-0"
          >
            Post an Opportunity &rarr;
          </Link>
        </div>
      </section>
    </div>
  );
}
