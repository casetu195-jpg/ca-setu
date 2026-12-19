import React from 'react';
import { Link } from 'react-router-dom';
import SEO from '../components/common/SEO';
import { InstagramIcon } from '../components/common/SocialIcons';
import FounderPortrait from '../components/common/FounderPortrait';
import {
  GraduationCap,
  Briefcase,
  Building2,
  ShieldCheck,
  Target,
  Compass,
  ArrowRight,
  ExternalLink,
  Phone,
  Mail,
} from 'lucide-react';

export default function About() {
  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-12">
      <SEO
        title="About CA Dwar | Vision, Mission & CA Career Bridge"
        description="Learn about CA Dwar, India's dedicated career opportunities platform connecting Chartered Accountancy students and professionals with Articleship, Industrial Training, and CA Jobs."
        canonicalPath="/about"
      />

      {/* Hero Header */}
      <div className="text-center space-y-4 max-w-3xl mx-auto">
        <span className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#102A43] bg-[#EEF4F8] px-3.5 py-1.5 rounded-full border border-[#D9E2EC]">
          <span className="w-1.5 h-1.5 rounded-full bg-[#D6B25E]" aria-hidden="true" />
          About Our Platform
        </span>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-[#102A43] tracking-tight">
          India&apos;s Dedicated Career Platform for Chartered Accountants
        </h1>
        <p className="text-sm sm:text-base text-[#52616B] leading-relaxed">
          CA Dwar is a career opportunities platform focused on Chartered Accountancy students and professionals in India. We bridge the gap between aspiring finance professionals and meaningful career opportunities across CA Articleship, CA Industrial Training, and Qualified CA Jobs.
        </p>
      </div>

      {/* Vision & Mission Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white border border-[#D9E2EC] rounded-xl p-6 sm:p-8 shadow-2xs space-y-3">
          <div className="w-11 h-11 rounded-lg bg-[#EEF4F8] text-[#176B87] flex items-center justify-center border border-[#D9E2EC]">
            <Compass className="w-5 h-5" />
          </div>
          <h2 className="text-lg font-bold text-[#102A43]">Our Vision</h2>
          <p className="text-xs sm:text-sm text-[#52616B] leading-relaxed">
            To become India&apos;s most trusted and accessible career opportunities platform for the Chartered Accountancy community, creating a bridge between aspiring CA professionals and meaningful career opportunities.
          </p>
        </div>

        <div className="bg-white border border-[#D9E2EC] rounded-xl p-6 sm:p-8 shadow-2xs space-y-3">
          <div className="w-11 h-11 rounded-lg bg-[#FBF6EA] text-[#9A7422] flex items-center justify-center border border-[#D6B25E]/35">
            <Target className="w-5 h-5" />
          </div>
          <h2 className="text-lg font-bold text-[#102A43]">Our Mission</h2>
          <p className="text-xs sm:text-sm text-[#52616B] leading-relaxed">
            To simplify the discovery of CA Articleship, Industrial Training, and CA job opportunities by bringing relevant openings together on one accessible platform and helping recruiters connect with suitable CA talent.
          </p>
        </div>
      </div>

      {/* Three Core Opportunity Streams */}
      <div className="space-y-6">
        <div className="text-center space-y-1">
          <h2 className="text-xl sm:text-2xl font-bold text-[#102A43]">
            Our Core Focus Areas
          </h2>
          <p className="text-xs sm:text-sm text-[#52616B]">
            Every opportunity on CA Dwar aligns with standard Chartered Accountancy career stages.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white border border-[#D9E2EC] border-t-[3px] border-t-[#102A43] rounded-xl p-6 shadow-2xs space-y-3">
            <div className="w-10 h-10 rounded-lg bg-[#EEF4F8] text-[#102A43] flex items-center justify-center font-bold border border-[#D9E2EC]">
              <GraduationCap className="w-5 h-5 text-[#176B87]" />
            </div>
            <h3 className="text-base font-bold text-[#102A43]">1. CA Articleship</h3>
            <p className="text-xs text-[#52616B] leading-relaxed">
              Connecting CA Inter students (Both Groups or Single Group cleared) with reputable practicing CA firms for mandatory practical articleship training across Statutory Audit, Internal Audit, Direct Tax, GST, and Advisory.
            </p>
            <Link
              to="/articleship"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#176B87] hover:underline pt-2"
            >
              <span>Explore Articleship</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="bg-white border border-[#D9E2EC] border-t-[3px] border-t-[#176B87] rounded-xl p-6 shadow-2xs space-y-3">
            <div className="w-10 h-10 rounded-lg bg-[#EEF4F8] text-[#176B87] flex items-center justify-center font-bold border border-[#D9E2EC]">
              <Briefcase className="w-5 h-5" />
            </div>
            <h3 className="text-base font-bold text-[#102A43]">2. CA Industrial Training</h3>
            <p className="text-xs text-[#52616B] leading-relaxed">
              Curated openings for CA Finalists looking for high-exposure 9 to 12 months industrial training in Investment Banking, Private Equity, Corporate FP&amp;A, Treasury, and multinational financial institutions.
            </p>
            <Link
              to="/industrial-training"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#176B87] hover:underline pt-2"
            >
              <span>Explore Industrial Training</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="bg-white border border-[#D9E2EC] border-t-[3px] border-t-[#D6B25E] rounded-xl p-6 shadow-2xs space-y-3">
            <div className="w-10 h-10 rounded-lg bg-[#FBF6EA] text-[#9A7422] flex items-center justify-center font-bold border border-[#D6B25E]/35">
              <Building2 className="w-5 h-5" />
            </div>
            <h3 className="text-base font-bold text-[#102A43]">3. Qualified CA Jobs</h3>
            <p className="text-xs text-[#52616B] leading-relaxed">
              Career opportunities for fresh and experienced Qualified Chartered Accountants with leading firms, corporate enterprises, and startups seeking finance, compliance, taxation, and controller talent.
            </p>
            <Link
              to="/ca-jobs"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#176B87] hover:underline pt-2"
            >
              <span>Explore CA Jobs</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </div>

      {/* Value to Stakeholders */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 bg-white border border-[#D9E2EC] rounded-xl p-6 sm:p-8 shadow-2xs">
        <div className="space-y-3">
          <h3 className="text-base font-bold text-[#102A43]">
            For Students &amp; CA Professionals
          </h3>
          <ul className="space-y-2 text-xs text-[#52616B] leading-relaxed">
            <li className="flex items-start gap-2">
              <ShieldCheck className="w-4 h-4 text-[#176B87] shrink-0 mt-0.5" />
              <span>Direct access to verified CA firms and corporate openings without unverified social forward chains.</span>
            </li>
            <li className="flex items-start gap-2">
              <ShieldCheck className="w-4 h-4 text-[#176B87] shrink-0 mt-0.5" />
              <span>Search filters tailored to CA requirements: Attempts, Groups Cleared, Specialization Domains, and Locations.</span>
            </li>
            <li className="flex items-start gap-2">
              <ShieldCheck className="w-4 h-4 text-[#176B87] shrink-0 mt-0.5" />
              <span>Transparent opportunity descriptions, stipends, and direct contact details.</span>
            </li>
          </ul>
        </div>

        <div className="space-y-3">
          <h3 className="text-base font-bold text-[#102A43]">
            For CA Firms &amp; Recruiters
          </h3>
          <ul className="space-y-2 text-xs text-[#52616B] leading-relaxed">
            <li className="flex items-start gap-2">
              <ShieldCheck className="w-4 h-4 text-[#102A43] shrink-0 mt-0.5" />
              <span>Reach a dedicated talent pool of CA Inter students, CA Finalists, and qualified Chartered Accountants.</span>
            </li>
            <li className="flex items-start gap-2">
              <ShieldCheck className="w-4 h-4 text-[#102A43] shrink-0 mt-0.5" />
              <span>Publish detailed vacancy requirements with attempt criteria, group requirements, and domain specifics.</span>
            </li>
            <li className="flex items-start gap-2">
              <ShieldCheck className="w-4 h-4 text-[#102A43] shrink-0 mt-0.5" />
              <span>Maintain your firm&apos;s professional presence in the Chartered Accountancy community.</span>
            </li>
          </ul>
        </div>
      </div>

      {/* Founder Story & Official Links */}
      <section aria-labelledby="founder-story-heading" className="bg-white border border-[#D9E2EC] rounded-2xl overflow-hidden shadow-xs">
        {/* Top Corporate Navy Banner with Refined Gold Divider */}
        <div className="bg-[#102A43] px-6 sm:px-8 py-6 sm:py-8 text-white border-b-2 border-[#D6B25E]">
          <div className="flex flex-wrap items-center gap-2 mb-3">
            <span className="inline-block w-2 h-2 rounded-full bg-[#D6B25E]" />
            <span className="text-[11px] font-bold uppercase tracking-widest text-[#D6B25E]">
              Founder Story
            </span>
          </div>
          <h2 id="founder-story-heading" className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white leading-snug">
            &ldquo;I Did Not Lack Skill. I Lacked Visibility.&rdquo;
          </h2>
          <p className="text-xs sm:text-sm text-slate-200 mt-2 font-medium leading-relaxed">
            Mohit Pandey &middot; Founder, CA Dwar &middot; Private Equity, Motilal Oswal Alternates
          </p>
        </div>

        <div className="p-6 sm:p-8 lg:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Column: Studio-Framed Founder Portrait, Identity & Official Links */}
          <div className="lg:col-span-4 space-y-5 lg:sticky lg:top-24">
            <div className="bg-[#102A43] border border-[#176B87]/35 rounded-xl overflow-hidden shadow-sm">
              <FounderPortrait />
              <div className="px-4 sm:px-5 pb-5 pt-1 text-white space-y-1.5 border-t border-[#D6B25E]/30">
                <h3 className="text-lg sm:text-xl font-extrabold tracking-tight text-white pt-2">
                  Mohit Pandey
                </h3>
                <p className="text-xs sm:text-sm font-semibold text-[#D6B25E]">
                  Founder, CA Dwar
                </p>
                <p className="text-xs font-medium text-slate-200 leading-snug">
                  Private Equity, Motilal Oswal Alternates
                </p>
              </div>
            </div>

            {/* Key Research Milestones */}
            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="bg-[#F7F8FA] border border-[#D9E2EC] rounded-lg p-2.5">
                <div className="text-sm sm:text-base font-extrabold text-[#102A43]">28</div>
                <div className="text-[10px] font-semibold text-[#52616B] leading-tight mt-0.5">
                  Interviews Faced
                </div>
              </div>
              <div className="bg-[#F7F8FA] border border-[#D9E2EC] rounded-lg p-2.5">
                <div className="text-sm sm:text-base font-extrabold text-[#176B87]">100+</div>
                <div className="text-[10px] font-semibold text-[#52616B] leading-tight mt-0.5">
                  CA Students
                </div>
              </div>
              <div className="bg-[#FBF6EA] border border-[#D6B25E]/40 rounded-lg p-2.5">
                <div className="text-sm sm:text-base font-extrabold text-[#102A43]">45+</div>
                <div className="text-[10px] font-semibold text-[#52616B] leading-tight mt-0.5">
                  CA Firms
                </div>
              </div>
            </div>

            {/* Official Links & Direct Contact */}
            <div className="bg-[#F7F8FA] border border-[#D9E2EC] rounded-xl p-4 space-y-3">
              <div className="text-[11px] font-bold uppercase tracking-wider text-[#102A43]">
                Connect &amp; Official Channels
              </div>
              <div className="flex flex-col gap-2">
                <a
                  href="https://www.linkedin.com/in/mohitpandey195"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-between gap-2 px-3.5 py-2 bg-[#102A43] hover:bg-[#176B87] text-white text-xs font-semibold rounded-lg transition-colors"
                >
                  <span className="inline-flex items-center gap-2">
                    <svg className="w-3.5 h-3.5 fill-current shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                      <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.46 10.9h2.77v8.37H6.46v-8.37M7.85 6.46a1.61 1.61 0 1 0 0 3.22 1.61 1.61 0 0 0 0-3.22Z" />
                    </svg>
                    <span>Founder LinkedIn</span>
                  </span>
                  <ExternalLink className="w-3 h-3 shrink-0" />
                </a>
                <a
                  href="https://www.linkedin.com/company/ca-dwar/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-between gap-2 px-3.5 py-2 bg-white hover:bg-[#EEF4F8] text-[#102A43] text-xs font-semibold rounded-lg border border-[#D9E2EC] transition-colors"
                >
                  <span className="inline-flex items-center gap-2">
                    <svg className="w-3.5 h-3.5 text-[#176B87] fill-current shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                      <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.46 10.9h2.77v8.37H6.46v-8.37M7.85 6.46a1.61 1.61 0 1 0 0 3.22 1.61 1.61 0 0 0 0-3.22Z" />
                    </svg>
                    <span>Company LinkedIn</span>
                  </span>
                  <ExternalLink className="w-3 h-3 text-[#52616B] shrink-0" />
                </a>
                <a
                  href="https://www.instagram.com/cadwar.in/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-between gap-2 px-3.5 py-2 bg-[#FBF6EA] hover:bg-[#F5ECD5] text-[#102A43] text-xs font-semibold rounded-lg border border-[#D6B25E]/45 transition-colors"
                >
                  <span className="inline-flex items-center gap-2">
                    <InstagramIcon className="w-3.5 h-3.5 text-[#102A43] fill-current shrink-0" />
                    <span>Instagram @cadwar.in</span>
                  </span>
                  <ExternalLink className="w-3 h-3 text-[#52616B] shrink-0" />
                </a>
              </div>

              <div className="pt-3 border-t border-[#D9E2EC] space-y-2 text-xs text-[#52616B]">
                <div className="flex items-center gap-2">
                  <Mail className="w-3.5 h-3.5 text-[#176B87] shrink-0" />
                  <a href="mailto:hellocadwar@gmail.com" className="text-[#176B87] underline font-medium break-all">
                    hellocadwar@gmail.com
                  </a>
                </div>
                <div className="flex items-center gap-2">
                  <Phone className="w-3.5 h-3.5 text-[#176B87] shrink-0" />
                  <a href="tel:+917263004376" className="text-[#102A43] font-medium hover:text-[#176B87]">
                    +91 7263004376
                  </a>
                </div>
              </div>
            </div>
          </div>

          {/* Right Column: Narrative Chapters */}
          <div className="lg:col-span-8 space-y-6">
            {/* Chapter 1 */}
            <div className="space-y-3 border-l-2 border-[#D6B25E] pl-4 sm:pl-5">
              <h3 className="text-base sm:text-lg font-extrabold text-[#102A43]">
                28 Interviews. One Question.
              </h3>
              <div className="space-y-2.5 text-xs sm:text-sm text-[#52616B] leading-relaxed">
                <p>
                  In May 2025, I cleared CA Intermediate and knew what I wanted next: a mid-size firm where I could learn audit, taxation and advisory under one roof.
                </p>
                <p>
                  But finding that opportunity was much harder than expected.
                </p>
                <p>
                  I went through almost 28 interviews before finally securing my articleship in Borivali. When it was time for industrial training, I faced the same challenge all over again.
                </p>
                <p className="font-semibold text-[#102A43]">
                  One question kept coming back:
                </p>
                <p className="bg-[#EEF4F8] border border-[#D9E2EC] rounded-lg px-4 py-2.5 font-bold text-[#102A43]">
                  Where are the vacancies actually posted?
                </p>
              </div>
            </div>

            {/* Chapter 2 */}
            <div className="space-y-3 border-l-2 border-[#D6B25E] pl-4 sm:pl-5">
              <h3 className="text-base sm:text-lg font-extrabold text-[#102A43]">
                The Problem Nobody Was Solving
              </h3>
              <div className="space-y-2.5 text-xs sm:text-sm text-[#52616B] leading-relaxed">
                <p>I decided to investigate the problem further.</p>
                <p className="font-semibold text-[#102A43]">
                  I spoke with 100+ CA students and 45+ CA firms.
                </p>
                <p>What I discovered was simple:</p>
                <p>
                  Firms were hiring. Students were willing and capable. But they could not find each other.
                </p>
                <p className="font-semibold text-[#102A43] pt-1">
                  Vacancies were scattered across:
                </p>
                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-[#102A43] font-medium">
                  <li className="flex items-center gap-2 bg-[#F7F8FA] border border-[#D9E2EC] rounded-lg px-3 py-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#D6B25E] shrink-0" />
                    <span>WhatsApp groups</span>
                  </li>
                  <li className="flex items-center gap-2 bg-[#F7F8FA] border border-[#D9E2EC] rounded-lg px-3 py-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#D6B25E] shrink-0" />
                    <span>Telegram channels</span>
                  </li>
                  <li className="flex items-center gap-2 bg-[#F7F8FA] border border-[#D9E2EC] rounded-lg px-3 py-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#D6B25E] shrink-0" />
                    <span>Firm websites</span>
                  </li>
                  <li className="flex items-center gap-2 bg-[#F7F8FA] border border-[#D9E2EC] rounded-lg px-3 py-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#D6B25E] shrink-0" />
                    <span>LinkedIn job posts</span>
                  </li>
                  <li className="flex items-center gap-2 bg-[#F7F8FA] border border-[#D9E2EC] rounded-lg px-3 py-2 sm:col-span-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#D6B25E] shrink-0" />
                    <span>Partners&apos; personal LinkedIn posts</span>
                  </li>
                </ul>
                <p className="text-[#176B87] font-bold pt-1">
                  The shortage was never of opportunities. It was of one reliable place to find them.
                </p>
              </div>
            </div>

            {/* Chapter 3 */}
            <div className="space-y-3 border-l-2 border-[#D6B25E] pl-4 sm:pl-5">
              <h3 className="text-base sm:text-lg font-extrabold text-[#102A43]">
                So I Built the Door
              </h3>
              <div className="space-y-2.5 text-xs sm:text-sm text-[#52616B] leading-relaxed">
                <p>I named it CA Dwar.</p>
                <p className="font-semibold text-[#102A43]">Dwar means Door.</p>
                <p>
                  The idea was simple: Every CA student should have one door to every opportunity.
                </p>
                <p>
                  CA Dwar brings scattered vacancies together into one platform, making Articleship, Industrial Training and CA Qualified Jobs easier to discover.
                </p>
              </div>
            </div>

            {/* Chapter 4 */}
            <div className="space-y-3 border-l-2 border-[#D6B25E] pl-4 sm:pl-5">
              <h3 className="text-base sm:text-lg font-extrabold text-[#102A43]">
                Zero Tech Background. Full Commitment.
              </h3>
              <div className="space-y-2.5 text-xs sm:text-sm text-[#52616B] leading-relaxed">
                <p>I am a CA student, not a developer.</p>
                <p>
                  I learned from a friend, asked countless questions and put in long hours alongside my articleship and CA studies until CA Dwar went live.
                </p>
                <p className="font-semibold text-[#102A43]">
                  I built CA Dwar on one belief:
                </p>
              </div>
              <blockquote className="bg-[#102A43] text-white rounded-xl p-4 sm:p-5 border-b-2 border-[#D6B25E] shadow-2xs">
                <p className="text-sm sm:text-base font-bold tracking-tight text-white">
                  &ldquo;The student who lives a problem is the best person to solve it.&rdquo;
                </p>
              </blockquote>
            </div>
          </div>
        </div>
      </section>

      {/* Regulatory Awareness Notice */}
      <div className="bg-white border border-[#D9E2EC] rounded-xl p-5 text-xs text-[#52616B] space-y-1.5">
        <strong className="text-[#102A43] font-bold block">
          Regulatory Awareness Notice
        </strong>
        <p className="leading-relaxed text-[11px] sm:text-xs">
          CA Dwar is an independent private career marketplace built for the Chartered Accountancy fraternity. It is not affiliated, officially associated, or endorsed by The Institute of Chartered Accountants of India (ICAI). All institute trademarks and designated names belong to their respective owners.
        </p>
      </div>
    </div>
  );
}
