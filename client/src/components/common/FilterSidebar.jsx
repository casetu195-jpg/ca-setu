import React from 'react';
import {
  CATEGORY_OPTIONS,
  getStipendOptionsForCategory,
  resolveCanonicalDomainLabel,
  normalizeCityName,
} from '../../utils/jobFilters';
import { X, Filter, RotateCcw } from 'lucide-react';

export default function FilterSidebar({
  category = 'all',
  onCategoryChange,
  selectedFilters,
  onFilterChange,
  onResetFilters,
  availableCities = [],
  availableDomains = [],
  activeFilterCount = 0,
  totalResultsCount = 0,
  isOpenMobile = false,
  onCloseMobile,
}) {
  const stipendOptions = getStipendOptionsForCategory(category);

  const selectedCitiesNormalized = (selectedFilters.cities || []).map((c) =>
    normalizeCityName(c).toLowerCase()
  );
  const selectedDomainsNormalized = (selectedFilters.domains || []).map((d) =>
    resolveCanonicalDomainLabel(d).toLowerCase()
  );

  const handleCityToggle = (cityValue) => {
    const normTarget = normalizeCityName(cityValue).toLowerCase();
    const current = selectedFilters.cities || [];
    const exists = current.some((c) => normalizeCityName(c).toLowerCase() === normTarget);
    const updated = exists
      ? current.filter((c) => normalizeCityName(c).toLowerCase() !== normTarget)
      : [...current, cityValue];
    onFilterChange('city', updated);
  };

  const handleDomainToggle = (domainValue) => {
    const normTarget = resolveCanonicalDomainLabel(domainValue).toLowerCase();
    const current = selectedFilters.domains || [];
    const exists = current.some((d) => resolveCanonicalDomainLabel(d).toLowerCase() === normTarget);
    const updated = exists
      ? current.filter((d) => resolveCanonicalDomainLabel(d).toLowerCase() !== normTarget)
      : [...current, domainValue];
    onFilterChange('domain', updated);
  };

  const handleStipendToggle = (stipendValue) => {
    const current = selectedFilters.stipends || [];
    const exists = current.includes(stipendValue);
    const updated = exists
      ? current.filter((s) => s !== stipendValue)
      : [...current, stipendValue];
    onFilterChange('stipend', updated);
  };

  const content = (
    <div className="space-y-6">
      {/* Header & Reset */}
      <div className="flex items-center justify-between pb-3 border-b border-[#D9E2EC]">
        <div className="flex items-center gap-2">
          <Filter className="w-4 h-4 text-[#176B87]" />
          <h3 className="text-sm font-bold uppercase tracking-wider text-[#102A43]">
            Filters
          </h3>
          {activeFilterCount > 0 && (
            <span className="px-1.5 py-0.5 text-[10px] font-bold bg-[#EEF4F8] text-[#176B87] rounded-full border border-[#176B87]/25">
              {activeFilterCount}
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={onResetFilters}
          className="text-xs text-[#176B87] hover:text-[#102A43] hover:underline flex items-center gap-1 font-semibold cursor-pointer"
        >
          <RotateCcw className="w-3 h-3" />
          <span>Reset Filters</span>
        </button>
      </div>

      {/* 1. Job Category */}
      <div>
        <label className="block text-xs font-bold uppercase tracking-wider text-[#102A43] mb-2.5">
          1. Job Category
        </label>
        <div className="space-y-1.5">
          {CATEGORY_OPTIONS.map((opt) => {
            const isSelected = category === opt.value;
            return (
              <label
                key={opt.value}
                className={`flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg text-xs cursor-pointer transition-colors ${
                  isSelected
                    ? 'bg-[#EEF4F8] text-[#102A43] font-bold'
                    : 'text-[#52616B] hover:bg-[#F7F8FA] hover:text-[#102A43]'
                }`}
              >
                <input
                  type="radio"
                  name="job-category-filter"
                  checked={isSelected}
                  onChange={() => onCategoryChange(opt.value)}
                  className="text-[#176B87] focus:ring-[#176B87] cursor-pointer"
                />
                <span>{opt.label}</span>
              </label>
            );
          })}
        </div>
      </div>

      {/* 2. Location (City) */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <label className="block text-xs font-bold uppercase tracking-wider text-[#102A43]">
            2. Location (City)
          </label>
          {(selectedFilters.cities || []).length > 0 && (
            <button
              type="button"
              onClick={() => onFilterChange('city', [])}
              className="text-[11px] text-[#176B87] hover:underline font-medium"
            >
              Clear
            </button>
          )}
        </div>
        <div className="space-y-1.5 max-h-52 overflow-y-auto pr-1">
          {availableCities.map((c) => {
            const isChecked = selectedCitiesNormalized.includes(normalizeCityName(c).toLowerCase());
            return (
              <label
                key={c}
                className="flex items-center gap-2 text-xs text-[#52616B] hover:text-[#102A43] cursor-pointer py-0.5"
              >
                <input
                  type="checkbox"
                  checked={isChecked}
                  onChange={() => handleCityToggle(c)}
                  className="rounded border-[#D9E2EC] text-[#176B87] focus:ring-[#176B87] cursor-pointer"
                />
                <span className={isChecked ? 'font-semibold text-[#102A43]' : ''}>{c}</span>
              </label>
            );
          })}
        </div>
      </div>

      {/* 3. Domain */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <label className="block text-xs font-bold uppercase tracking-wider text-[#102A43]">
            3. Domain
          </label>
          {(selectedFilters.domains || []).length > 0 && (
            <button
              type="button"
              onClick={() => onFilterChange('domain', [])}
              className="text-[11px] text-[#176B87] hover:underline font-medium"
            >
              Clear
            </button>
          )}
        </div>
        <div className="space-y-1.5 max-h-56 overflow-y-auto pr-1">
          {availableDomains.map((d) => {
            const isChecked = selectedDomainsNormalized.includes(
              resolveCanonicalDomainLabel(d).toLowerCase()
            );
            return (
              <label
                key={d}
                className="flex items-center gap-2 text-xs text-[#52616B] hover:text-[#102A43] cursor-pointer py-0.5"
              >
                <input
                  type="checkbox"
                  checked={isChecked}
                  onChange={() => handleDomainToggle(d)}
                  className="rounded border-[#D9E2EC] text-[#176B87] focus:ring-[#176B87] cursor-pointer"
                />
                <span className={isChecked ? 'font-semibold text-[#102A43]' : ''}>{d}</span>
              </label>
            );
          })}
        </div>
      </div>

      {/* 4. Stipend / Salary */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <label className="block text-xs font-bold uppercase tracking-wider text-[#102A43]">
            4. {category === 'ca-jobs' ? 'Salary (CTC)' : 'Stipend / Salary'}
          </label>
          {(selectedFilters.stipends || []).length > 0 && (
            <button
              type="button"
              onClick={() => onFilterChange('stipend', [])}
              className="text-[11px] text-[#176B87] hover:underline font-medium"
            >
              Clear
            </button>
          )}
        </div>
        <div className="space-y-1.5">
          {stipendOptions.map((opt) => {
            const isChecked = (selectedFilters.stipends || []).includes(opt.value);
            return (
              <label
                key={opt.value}
                className="flex items-center gap-2 text-xs text-[#52616B] hover:text-[#102A43] cursor-pointer py-0.5"
              >
                <input
                  type="checkbox"
                  checked={isChecked}
                  onChange={() => handleStipendToggle(opt.value)}
                  className="rounded border-[#D9E2EC] text-[#176B87] focus:ring-[#176B87] cursor-pointer"
                />
                <span className={isChecked ? 'font-semibold text-[#102A43]' : ''}>
                  {opt.label}
                </span>
              </label>
            );
          })}
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Left Sidebar */}
      <aside className="hidden lg:block w-68 shrink-0 bg-white border border-[#D9E2EC] rounded-xl p-5 h-fit sticky top-20">
        {content}
      </aside>

      {/* Mobile Drawer */}
      {isOpenMobile && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#102A43]/50 backdrop-blur-xs transition-opacity"
            onClick={onCloseMobile}
          />
          <div className="relative ml-auto w-full max-w-xs bg-white h-full shadow-2xl p-6 overflow-y-auto flex flex-col justify-between z-10">
            <div>
              <div className="flex items-center justify-between pb-4 border-b border-[#D9E2EC] mb-4">
                <h3 className="font-bold text-[#102A43]">Filter Vacancies</h3>
                <button
                  type="button"
                  onClick={onCloseMobile}
                  aria-label="Close Filters"
                  className="p-1 rounded-md text-[#52616B] hover:text-[#102A43]"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              {content}
            </div>

            <div className="pt-6 border-t border-[#D9E2EC] mt-6 flex gap-2">
              <button
                type="button"
                onClick={onResetFilters}
                className="px-4 py-2.5 border border-[#D9E2EC] text-[#102A43] font-semibold text-xs rounded-lg hover:bg-[#F7F8FA]"
              >
                Reset
              </button>
              <button
                type="button"
                onClick={onCloseMobile}
                className="flex-1 py-2.5 bg-[#102A43] hover:bg-[#176B87] text-white font-semibold text-xs rounded-lg transition-colors"
              >
                Show {totalResultsCount} Vacancies
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
