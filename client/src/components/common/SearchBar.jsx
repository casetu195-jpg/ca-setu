import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, MapPin, Layers, ArrowRight, ChevronDown } from 'lucide-react';
import { initialCities } from '../../services/mockData';

export default function SearchBar({
  initialQuery = '',
  initialCity = '',
  initialCategory = '',
  onSearch,
  compact = false,
}) {
  const [query, setQuery] = useState(initialQuery);
  const [city, setCity] = useState(initialCity);
  const [category, setCategory] = useState(initialCategory || 'all');
  const navigate = useNavigate();

  const handleSubmit = (e) => {
    e.preventDefault();

    if (onSearch) {
      onSearch({ query, city, category });
      return;
    }

    const targetPath =
      category === 'articleship'
        ? '/articleship'
        : category === 'industrial-training'
        ? '/industrial-training'
        : category === 'ca-jobs'
        ? '/ca-jobs'
        : '/jobs';

    const params = new URLSearchParams();
    if (query) params.set('q', query);
    if (city && city !== 'all') params.set('city', city);

    navigate(`${targetPath}?${params.toString()}`);
  };

  return (
    <form
      onSubmit={handleSubmit}
      className={`bg-white rounded-xl border border-[#D9E2EC] shadow-sm focus-within:border-[#176B87] transition-colors p-2 ${
        compact ? 'max-w-4xl' : 'max-w-5xl'
      } mx-auto`}
    >
      <div className="flex flex-col md:flex-row md:items-center gap-1 md:gap-0">
        {/* Role, Company, Domain Input */}
        <div className="flex-1 min-w-0 flex items-center h-11 px-3.5 border-b md:border-b-0 md:border-r border-[#E2E8F0]">
          <Search className="w-4 h-4 text-[#52616B] mr-2.5 shrink-0" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Role, company or domain (e.g. Audit, Tax)"
            aria-label="Search role, company or domain"
            className="w-full h-full min-w-0 text-sm text-[#102A43] placeholder-[#52616B]/70 focus:outline-none bg-transparent"
          />
        </div>

        {/* Location Dropdown */}
        <div className="relative md:w-52 lg:w-56 shrink-0 flex items-center h-11 px-3.5 border-b md:border-b-0 md:border-r border-[#E2E8F0]">
          <MapPin className="w-4 h-4 text-[#176B87] mr-2 shrink-0" />
          <select
            value={city}
            onChange={(e) => setCity(e.target.value)}
            aria-label="Filter by city"
            className="w-full h-full appearance-none pr-6 text-sm text-[#102A43] font-medium focus:outline-none bg-transparent cursor-pointer truncate"
          >
            <option value="">Any City (Pan-India)</option>
            {initialCities.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <ChevronDown className="w-4 h-4 text-[#52616B] pointer-events-none absolute right-3 shrink-0" />
        </div>

        {/* Category Selector */}
        <div className="relative md:w-44 lg:w-48 shrink-0 flex items-center h-11 px-3.5">
          <Layers className="w-4 h-4 text-[#176B87] mr-2 shrink-0" />
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            aria-label="Filter by category"
            className="w-full h-full appearance-none pr-6 text-sm text-[#102A43] font-medium focus:outline-none bg-transparent cursor-pointer truncate"
          >
            <option value="all">All Categories</option>
            <option value="articleship">Articleship</option>
            <option value="industrial-training">Industrial Training</option>
            <option value="ca-jobs">CA Jobs</option>
          </select>
          <ChevronDown className="w-4 h-4 text-[#52616B] pointer-events-none absolute right-3 shrink-0" />
        </div>

        {/* Submit Button */}
        <div className="pt-1.5 md:pt-0 md:pl-2 shrink-0">
          <button
            type="submit"
            className="w-full md:w-auto h-11 px-6 bg-[#102A43] hover:bg-[#176B87] text-white text-sm font-semibold rounded-lg transition-colors inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
          >
            <span>Search</span>
            <ArrowRight className="w-4 h-4 shrink-0" />
          </button>
        </div>
      </div>
    </form>
  );
}
