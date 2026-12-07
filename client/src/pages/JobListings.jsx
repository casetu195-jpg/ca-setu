import React, { useState, useMemo, useRef, useEffect } from 'react';
import { useLocation, useSearchParams, useNavigate } from 'react-router-dom';
import { useJobs } from '../context/JobContext';
import JobCard from '../components/common/JobCard';
import FilterSidebar from '../components/common/FilterSidebar';
import SEO from '../components/common/SEO';
import {
  CATEGORY_OPTIONS,
  getAvailableCities,
  getAvailableDomains,
  getStipendLabel,
  normalizeCityName,
  resolveCanonicalDomainLabel,
  filterAndSortJobs,
  paginateJobs,
} from '../utils/jobFilters';
import {
  Search,
  SlidersHorizontal,
  Briefcase,
  Inbox,
  X,
  RotateCcw,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';

const ITEMS_PER_PAGE = 12;

export default function JobListings() {
  const location = useLocation();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { jobs, jobsLoading } = useJobs();
  const resultsTopRef = useRef(null);

  // Determine category based on route or query parameter
  const currentPath = location.pathname;
  const categoryParam = searchParams.get('category');
  const category =
    currentPath === '/industrial-training' || categoryParam === 'industrial-training'
      ? 'industrial-training'
      : currentPath === '/ca-jobs' || categoryParam === 'ca-jobs'
      ? 'ca-jobs'
      : currentPath === '/articleship' || categoryParam === 'articleship'
      ? 'articleship'
      : currentPath === '/jobs'
      ? 'all'
      : 'articleship';

  const categoryTitle =
    category === 'industrial-training'
      ? 'CA Industrial Training Opportunities'
      : category === 'ca-jobs'
      ? 'Qualified CA Jobs & Careers'
      : category === 'all'
      ? 'All CA Opportunities'
      : 'CA Articleship Vacancies';

  const categorySubtitle =
    category === 'industrial-training'
      ? 'High-impact 9–12 months training in PE, Investment Banking, FMCG, and MNC Banks for CA Finalists.'
      : category === 'ca-jobs'
      ? 'Full-time finance, assurance, tax, and CFO advisory roles for freshly qualified and experienced CAs.'
      : category === 'all'
      ? 'Explore verified Articleship, Industrial Training, and CA Jobs across top firms in India.'
      : 'Mandatory practical training under active ICAI Certificate of Practice holders in reputable CA firms.';

  const seoTitle =
    category === 'industrial-training'
      ? 'CA Industrial Training Opportunities | CA Dwar'
      : category === 'ca-jobs'
      ? 'Chartered Accountant Jobs & Careers | CA Dwar'
      : category === 'all'
      ? 'Explore CA Opportunities: Articleship, Training & Jobs | CA Dwar'
      : 'CA Articleship Vacancies & Opportunities | CA Dwar';

  const seoDescription =
    category === 'industrial-training'
      ? 'Explore premier CA Industrial Training openings in Investment Banking, Private Equity, FP&A, and corporate finance across India on CA Dwar.'
      : category === 'ca-jobs'
      ? 'Discover career opportunities for qualified Chartered Accountants and fresh CA graduates across leading firms and corporates in India on CA Dwar.'
      : category === 'all'
      ? 'Browse verified CA Articleship, Industrial Training, and CA Jobs across India on CA Dwar. Discover openings and connect with recruiters.'
      : 'Find verified CA Articleship vacancies across top CA firms in India. Apply for statutory audit, tax, and advisory articleship roles on CA Dwar.';

  const seoCanonical =
    category === 'industrial-training'
      ? '/industrial-training'
      : category === 'ca-jobs'
      ? '/ca-jobs'
      : category === 'all'
      ? '/jobs'
      : '/articleship';

  // Search, Sort, Pagination & Mobile Drawer state
  const urlQuery = searchParams.get('q') || '';
  const [prevUrlQuery, setPrevUrlQuery] = useState(urlQuery);
  const [searchQuery, setSearchQuery] = useState(urlQuery);
  if (urlQuery !== prevUrlQuery) {
    setPrevUrlQuery(urlQuery);
    setSearchQuery(urlQuery);
  }

  const sortBy = searchParams.get('sort') || 'newest';
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);

  const rawPageParam = parseInt(searchParams.get('page') || '1', 10);
  const requestedPage = Number.isNaN(rawPageParam) || rawPageParam < 1 ? 1 : rawPageParam;

  // Parse active filters from URL using exact parameter keys
  const selectedFilters = useMemo(() => {
    const parseValues = (key) => {
      const vals = searchParams.getAll(key);
      return vals
        .flatMap((v) => v.split(','))
        .map((v) => v.trim())
        .filter(Boolean);
    };

    return {
      cities: parseValues('city'),
      domains: parseValues('domain'),
      stipends: parseValues('stipend'),
    };
  }, [searchParams]);

  // Dynamic filter options tailored to active category and live dataset
  const availableCities = useMemo(() => getAvailableCities(jobs, category), [jobs, category]);
  const availableDomains = useMemo(() => getAvailableDomains(jobs, category), [jobs, category]);

  // Filter & sort vacancies cleanly using shared filter engine
  const filteredJobs = useMemo(() => {
    return filterAndSortJobs(jobs, {
      category,
      query: searchQuery,
      cities: selectedFilters.cities,
      domains: selectedFilters.domains,
      stipends: selectedFilters.stipends,
      sortBy,
    });
  }, [jobs, category, searchQuery, selectedFilters, sortBy]);

  // Paginate results
  const pagination = useMemo(() => {
    return paginateJobs(filteredJobs, requestedPage, ITEMS_PER_PAGE);
  }, [filteredJobs, requestedPage]);

  // Handlers
  const updateUrlParams = (updater, resetPage = true, options = {}) => {
    setSearchParams(
      (prev) => {
        const newParams = new URLSearchParams(prev);
        updater(newParams);
        if (resetPage) {
          newParams.delete('page');
        }
        return newParams;
      },
      options
    );
  };

  // Debounce syncing typed searchQuery into URL ?q= so fast keystrokes never drop
  useEffect(() => {
    const trimmed = searchQuery.trim();
    if (trimmed === urlQuery.trim()) return;
    const timer = setTimeout(() => {
      setSearchParams(
        (prev) => {
          const newParams = new URLSearchParams(prev);
          if (trimmed) {
            newParams.set('q', trimmed);
          } else {
            newParams.delete('q');
          }
          newParams.delete('page');
          return newParams;
        },
        { replace: true }
      );
    }, 150);
    return () => clearTimeout(timer);
  }, [searchQuery, urlQuery, setSearchParams]);

  const handleFilterChange = (paramKey, values) => {
    updateUrlParams((params) => {
      params.delete(paramKey);
      values.forEach((v) => {
        if (v) params.append(paramKey, v);
      });
    }, true);
  };

  const handleCategoryChange = (nextCategory) => {
    const targetOption = CATEGORY_OPTIONS.find((o) => o.value === nextCategory) || CATEGORY_OPTIONS[0];
    const newParams = new URLSearchParams(searchParams);
    newParams.delete('category');
    newParams.delete('page');
    const qs = newParams.toString();
    navigate(qs ? `${targetOption.path}?${qs}` : targetOption.path);
  };

  const handleSearchInputChange = (e) => {
    setSearchQuery(e.target.value);
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    updateUrlParams((params) => {
      if (searchQuery.trim()) {
        params.set('q', searchQuery.trim());
      } else {
        params.delete('q');
      }
    }, true);
  };

  const handleClearSearch = () => {
    setSearchQuery('');
    updateUrlParams((params) => {
      params.delete('q');
    }, true);
  };

  const handleSortChange = (e) => {
    const nextSort = e.target.value;
    updateUrlParams((params) => {
      if (nextSort && nextSort !== 'newest') {
        params.set('sort', nextSort);
      } else {
        params.delete('sort');
      }
    }, true);
  };

  const handleResetFilters = () => {
    setSearchQuery('');
    setSearchParams(new URLSearchParams());
    if (category !== 'all') {
      navigate('/jobs');
    }
  };

  const handlePageChange = (nextPage) => {
    if (nextPage < 1 || nextPage > pagination.totalPages || nextPage === pagination.currentPage) {
      return;
    }
    updateUrlParams((params) => {
      if (nextPage === 1) {
        params.delete('page');
      } else {
        params.set('page', String(nextPage));
      }
    }, false);
    if (resultsTopRef.current) {
      resultsTopRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const removeSingleCity = (targetCity) => {
    const norm = normalizeCityName(targetCity).toLowerCase();
    handleFilterChange(
      'city',
      selectedFilters.cities.filter((c) => normalizeCityName(c).toLowerCase() !== norm)
    );
  };

  const removeSingleDomain = (targetDomain) => {
    const norm = resolveCanonicalDomainLabel(targetDomain).toLowerCase();
    handleFilterChange(
      'domain',
      selectedFilters.domains.filter((d) => resolveCanonicalDomainLabel(d).toLowerCase() !== norm)
    );
  };

  const removeSingleStipend = (targetStipend) => {
    handleFilterChange(
      'stipend',
      selectedFilters.stipends.filter((s) => s !== targetStipend)
    );
  };

  const activeFilterCount =
    (category !== 'all' ? 1 : 0) +
    selectedFilters.cities.length +
    selectedFilters.domains.length +
    selectedFilters.stipends.length;

  const hasAnyActiveCriteria = activeFilterCount > 0 || Boolean(searchQuery.trim());

  // Build visible page numbers with ellipsis for clean pagination UX
  const pageNumbers = useMemo(() => {
    const total = pagination.totalPages;
    const cur = pagination.currentPage;
    if (total <= 7) {
      return Array.from({ length: total }, (_, idx) => idx + 1);
    }
    const pages = [1];
    if (cur > 3) pages.push('ellipsis-start');
    const start = Math.max(2, cur - 1);
    const end = Math.min(total - 1, cur + 1);
    for (let p = start; p <= end; p++) {
      pages.push(p);
    }
    if (cur < total - 2) pages.push('ellipsis-end');
    pages.push(total);
    return pages;
  }, [pagination.totalPages, pagination.currentPage]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <SEO
        title={seoTitle}
        description={seoDescription}
        canonicalPath={seoCanonical}
      />

      {/* Page Header */}
      <div className="space-y-2">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#176FA8]">
          <Briefcase className="w-3.5 h-3.5" />
          <span>CA Opportunity Marketplace</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#173B63]">
          {categoryTitle}
        </h1>
        <p className="text-sm text-slate-600 max-w-3xl leading-relaxed">
          {categorySubtitle}
        </p>
      </div>

      {/* Search Bar & Controls Bar */}
      <div
        ref={resultsTopRef}
        className="bg-white border border-[#DCE5ED] rounded-2xl p-4 shadow-2xs space-y-4 scroll-mt-20"
      >
        <form onSubmit={handleSearchSubmit} className="flex gap-2">
          <div className="relative flex-1">
            <Search className="w-5 h-5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={handleSearchInputChange}
              placeholder="Search by role, company, city, or domain (e.g. Audit, Mumbai, EY)..."
              aria-label="Search vacancies"
              className="w-full pl-11 pr-9 py-2.5 text-sm text-[#152B45] rounded-xl border border-slate-200 focus:outline-hidden focus:border-[#176FA8] bg-slate-50/50"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={handleClearSearch}
                aria-label="Clear search"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-0.5"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
          <button
            type="submit"
            className="px-5 py-2.5 bg-[#173B63] hover:bg-[#176FA8] text-white text-sm font-semibold rounded-xl shadow-xs transition-colors shrink-0"
          >
            Search
          </button>
        </form>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-slate-100 text-xs">
          {/* Result Count */}
          <div className="text-slate-600 font-medium">
            {pagination.totalItems === 0 ? (
              <span>
                Showing <strong className="text-[#173B63] font-bold">0</strong> matching vacancies
              </span>
            ) : (
              <span>
                Showing{' '}
                <strong className="text-[#173B63] font-bold">
                  {pagination.startIndex + 1}–{pagination.endIndex}
                </strong>{' '}
                of <strong className="text-[#173B63] font-bold">{pagination.totalItems}</strong> matching vacancies
              </span>
            )}
          </div>

          {/* Sort & Mobile Filter Toggle */}
          <div className="flex items-center gap-3 flex-wrap">
            {/* Mobile Filter Button */}
            <button
              type="button"
              onClick={() => setMobileFilterOpen(true)}
              className="lg:hidden px-3 py-1.5 border border-[#DCE5ED] rounded-lg text-[#152B45] font-semibold flex items-center gap-1.5 hover:bg-slate-50"
            >
              <SlidersHorizontal className="w-3.5 h-3.5 text-[#176FA8]" />
              <span>Filters{activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}</span>
            </button>

            {hasAnyActiveCriteria && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="px-3 py-1.5 text-[#176FA8] bg-[#EEF6FC] hover:bg-[#DCE5ED]/60 rounded-lg font-semibold flex items-center gap-1 transition-colors"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Reset Filters</span>
              </button>
            )}

            {/* Sort Selector */}
            <div className="flex items-center gap-2 ml-auto sm:ml-0">
              <span className="text-slate-500">Sort by:</span>
              <select
                value={sortBy}
                onChange={handleSortChange}
                className="font-semibold text-[#152B45] bg-transparent border border-slate-200 rounded-lg px-2.5 py-1 text-xs focus:outline-hidden cursor-pointer"
              >
                <option value="newest">Latest Posted</option>
                <option value="stipend">Highest Stipend / CTC</option>
              </select>
            </div>
          </div>
        </div>

        {/* Active Filter Chips */}
        {hasAnyActiveCriteria && (
          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100 text-xs">
            <span className="text-slate-400 font-semibold uppercase tracking-wider text-[10px]">
              Active:
            </span>

            {category !== 'all' && (
              <button
                type="button"
                onClick={() => handleCategoryChange('all')}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#EEF6FC] text-[#173B63] border border-[#176FA8]/25 font-semibold hover:bg-[#DCE5ED]"
              >
                <span>Category: {CATEGORY_OPTIONS.find((c) => c.value === category)?.label}</span>
                <X className="w-3 h-3" />
              </button>
            )}

            {searchQuery.trim() && (
              <button
                type="button"
                onClick={handleClearSearch}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-slate-100 text-[#152B45] border border-slate-200 font-semibold hover:bg-slate-200"
              >
                <span>Search: "{searchQuery.trim()}"</span>
                <X className="w-3 h-3" />
              </button>
            )}

            {selectedFilters.cities.map((c) => (
              <button
                key={`chip-city-${c}`}
                type="button"
                onClick={() => removeSingleCity(c)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#EEF6FC] text-[#173B63] border border-[#176FA8]/25 font-semibold hover:bg-[#DCE5ED]"
              >
                <span>City: {normalizeCityName(c)}</span>
                <X className="w-3 h-3" />
              </button>
            ))}

            {selectedFilters.domains.map((d) => (
              <button
                key={`chip-domain-${d}`}
                type="button"
                onClick={() => removeSingleDomain(d)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#EEF6FC] text-[#173B63] border border-[#176FA8]/25 font-semibold hover:bg-[#DCE5ED]"
              >
                <span>Domain: {resolveCanonicalDomainLabel(d)}</span>
                <X className="w-3 h-3" />
              </button>
            ))}

            {selectedFilters.stipends.map((s) => (
              <button
                key={`chip-stipend-${s}`}
                type="button"
                onClick={() => removeSingleStipend(s)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#EEF6FC] text-[#173B63] border border-[#176FA8]/25 font-semibold hover:bg-[#DCE5ED]"
              >
                <span>{getStipendLabel(s, category)}</span>
                <X className="w-3 h-3" />
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Main Content Area: Filter Sidebar + Job Results */}
      <div className="flex gap-8 items-start">
        {/* Left Filter Sidebar */}
        <FilterSidebar
          category={category}
          onCategoryChange={handleCategoryChange}
          selectedFilters={selectedFilters}
          onFilterChange={handleFilterChange}
          onResetFilters={handleResetFilters}
          availableCities={availableCities}
          availableDomains={availableDomains}
          activeFilterCount={activeFilterCount}
          totalResultsCount={pagination.totalItems}
          isOpenMobile={mobileFilterOpen}
          onCloseMobile={() => setMobileFilterOpen(false)}
        />

        {/* Job Results Grid + Pagination */}
        <div className="flex-1 min-w-0 space-y-6">
          {jobsLoading && jobs.length === 0 ? (
            <div className="bg-white border border-[#DCE5ED] rounded-2xl p-12 text-center space-y-3">
              <div className="w-9 h-9 border-4 border-[#173B63] border-t-transparent rounded-full animate-spin mx-auto" />
              <p className="text-sm font-semibold text-slate-600">Loading vacancies...</p>
            </div>
          ) : pagination.items.length === 0 ? (
            /* Empty State */
            <div className="bg-white border border-[#DCE5ED] rounded-2xl p-12 text-center space-y-4">
              <div className="w-14 h-14 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
                <Inbox className="w-8 h-8" />
              </div>
              <h3 className="text-lg font-bold text-[#173B63]">
                No matching opportunities found
              </h3>
              <p className="text-sm text-slate-500 max-w-md mx-auto">
                We couldn't find any vacancies matching your active filter criteria. Try removing a filter or resetting to browse all opportunities.
              </p>
              <button
                type="button"
                onClick={handleResetFilters}
                className="px-4 py-2 bg-[#176FA8] text-white text-xs font-semibold rounded-lg hover:bg-[#135d8d] transition-colors"
              >
                Reset Filters
              </button>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {pagination.items.map((job) => (
                  <JobCard key={job.id} job={job} />
                ))}
              </div>

              {/* Pagination Controls */}
              {pagination.totalPages > 1 && (
                <nav
                  aria-label="Vacancy pagination"
                  className="bg-white border border-[#DCE5ED] rounded-2xl p-4 flex flex-col sm:flex-row items-center justify-between gap-3"
                >
                  <span className="text-xs text-slate-500 font-medium">
                    Page <strong className="text-[#173B63]">{pagination.currentPage}</strong> of{' '}
                    <strong className="text-[#173B63]">{pagination.totalPages}</strong>
                  </span>

                  <div className="flex items-center gap-1.5 flex-wrap justify-center">
                    <button
                      type="button"
                      onClick={() => handlePageChange(pagination.currentPage - 1)}
                      disabled={pagination.currentPage === 1}
                      className="px-3 py-1.5 rounded-lg border border-[#DCE5ED] text-xs font-semibold text-[#173B63] hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-1"
                    >
                      <ChevronLeft className="w-3.5 h-3.5" />
                      <span>Prev</span>
                    </button>

                    {pageNumbers.map((pageItem) =>
                      typeof pageItem === 'string' ? (
                        <span
                          key={pageItem}
                          className="px-2 py-1 text-xs text-slate-400 select-none"
                        >
                          …
                        </span>
                      ) : (
                        <button
                          key={pageItem}
                          type="button"
                          onClick={() => handlePageChange(pageItem)}
                          aria-current={pagination.currentPage === pageItem ? 'page' : undefined}
                          className={`min-w-[32px] px-2.5 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                            pagination.currentPage === pageItem
                              ? 'bg-[#173B63] text-white shadow-2xs'
                              : 'border border-[#DCE5ED] text-[#152B45] hover:bg-slate-50'
                          }`}
                        >
                          {pageItem}
                        </button>
                      )
                    )}

                    <button
                      type="button"
                      onClick={() => handlePageChange(pagination.currentPage + 1)}
                      disabled={pagination.currentPage === pagination.totalPages}
                      className="px-3 py-1.5 rounded-lg border border-[#DCE5ED] text-xs font-semibold text-[#173B63] hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-1"
                    >
                      <span>Next</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </nav>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
