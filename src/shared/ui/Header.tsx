import { useState, useEffect } from 'react';
import {
  Link,
  useSearchParams,
  useNavigate,
  useLocation,
} from 'react-router';

import { Checkbox } from '../components/Checkbox';
import { SearchSvg } from './icons/SearchSvg';
import { LogoSvg } from './LogoSvg/LogoSvg';
import { LanguageSwitch } from '../components/LanguageSwitch/LanguageSwitch';
import { useTranslation } from 'react-i18next';

import { FilterSortControls } from './FilterSortControls';
import { ActiveFilterChips } from './FilterSortControls';

import type { SortOption } from '@shared/ui/dropdowns/SortDropdown';
import type { FilterState } from '@shared/ui/dropdowns/FilterDropdown';

interface HeaderProps {
  showFilterSort?: boolean;
}

export function Header({
  showFilterSort = true,
}: HeaderProps) {
  const { t } = useTranslation();

  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const location = useLocation();

  const [searchQuery, setSearchQuery] = useState('');

  const selectedSort =
    (searchParams.get('sort') as SortOption) || undefined;

  const typeOfDeal: FilterState['typeOfDeal'] =
    searchParams.get('exchange') === 'true' ||
    searchParams.get('typeOfDeal') === 'exchangeOnly'
      ? 'exchangeOnly'
      : searchParams.get('typeOfDeal') === 'purchaseOnly'
        ? 'purchaseOnly'
        : 'both';

  const filters: FilterState = {
    condition:
      (searchParams.get('condition') as FilterState['condition']) ||
      'any',
    categories:
      searchParams.get('categories')?.split(',').filter(Boolean) ||
      [],
    typeOfDeal,
  };

  const exchangeOnly = filters.typeOfDeal === 'exchangeOnly';

  useEffect(() => {
    setSearchQuery(searchParams.get('q') || '');
  }, [searchParams]);

  const updateURLParams = (
    updates: Partial<{
      q: string;
      sort: SortOption;
      condition: string;
      categories: string[];
      typeOfDeal: string;
      exchange: boolean;
    }>
  ) => {
    const newParams = new URLSearchParams(searchParams);

    Object.entries(updates).forEach(([key, value]) => {
      if (
        value === undefined ||
        value === null ||
        value === '' ||
        (Array.isArray(value) && value.length === 0) ||
        (key === 'sort' && value === 'relevance') ||
        (key === 'condition' && value === 'any') ||
        (key === 'typeOfDeal' && value === 'both') ||
        (key === 'exchange' && value === false)
      ) {
        newParams.delete(key);
      } else if (Array.isArray(value)) {
        newParams.set(key, value.join(','));
      } else {
        newParams.set(key, String(value));
      }
    });

    if (location.pathname !== '/search') {
      navigate({
        pathname: '/search',
        search: newParams.toString(),
      });
    } else {
      setSearchParams(newParams);
    }
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    updateURLParams({
      q: searchQuery.trim(),
    });
  };

  const handleSortChange = (sort: SortOption) => {
    updateURLParams({ sort });
  };

  const handleFiltersChange = (newFilters: FilterState) => {
    updateURLParams({
      condition: newFilters.condition,
      categories: newFilters.categories,
      typeOfDeal: newFilters.typeOfDeal,
      exchange: newFilters.typeOfDeal === 'exchangeOnly',
    });
  };

  const handleExchangeOnlyChange = (checked: boolean) => {
    handleFiltersChange({
      ...filters,
      typeOfDeal: checked ? 'exchangeOnly' : 'both',
    });
  };

  return (
    <header className="bg-white w-full">
      <div className="px-4 sm:px-6 lg:px-8 xl:px-12">
        {/* Logo and language switch */}
        <div className="flex items-center justify-between py-4 px-[10px]">
          <Link to="/">
            <LogoSvg />
          </Link>

          <LanguageSwitch />
        </div>

        {/* Search Bar */}
        <div className="mb-[10px]">
          <form
            onSubmit={handleSearchSubmit}
            className="relative w-full"
          >
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t('common.searchBarPlaceholder')}
              className="w-full rounded-xl px-4 py-2.5 pr-10 text-sm sm:text-base text-text-black outline-none border border-gray-400 placeholder-gray-500 lg:py-3"
            />

            <button
              type="submit"
              className="absolute right-[10px] top-1/2 transform -translate-y-1/2 p-1 rounded-[8px] text-icons-black hover:bg-grass-100 outline-grass-500 focus:bg-grass-100 cursor-pointer"
            >
              <SearchSvg />
            </button>
          </form>
        </div>

        {/* Filter and Sort Controls */}
        <div className="relative flex items-center justify-between flex-wrap gap-2 mb-3">
          <Checkbox
            isChecked={exchangeOnly}
            onChange={() =>
              handleExchangeOnlyChange(!exchangeOnly)
            }
            label={t('common.exchangeOnly')}
          />

          {showFilterSort && (
            <FilterSortControls
              filters={filters}
              selectedSort={selectedSort}
              onFiltersChange={handleFiltersChange}
              onSortChange={handleSortChange}
            />
          )}
        </div>

        {/* Active Filters */}
        <ActiveFilterChips
          filters={filters}
          onFiltersChange={handleFiltersChange}
        />
      </div>
    </header>
  );
}
