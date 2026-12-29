import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { FilterDropdown } from '@shared/ui/dropdowns/FilterDropdown';
import { SortDropdown } from '@shared/ui/dropdowns/SortDropdown';

import { FilterSvg } from '../icons/FilterSvg';
import { SortSvg } from '../icons/SortSvg';

import type { FilterState } from '@shared/ui/dropdowns/FilterDropdown';
import type { SortOption } from '@shared/ui/dropdowns/SortDropdown';

type FilterSortControlsProps = {
  filters: FilterState;
  selectedSort?: SortOption;
  onFiltersChange: (filters: FilterState) => void;
  onSortChange: (sort: SortOption) => void;
};

export const FilterSortControls = ({
  filters,
  selectedSort,
  onFiltersChange,
  onSortChange,
}: FilterSortControlsProps) => {
  const { t } = useTranslation();

  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [isSortOpen, setIsSortOpen] = useState(false);

  const activeFiltersCount =
    (filters.condition !== 'any' ? 1 : 0) +
    filters.categories.length +
    (filters.typeOfDeal !== 'both' ? 1 : 0);

  const handleFilterClick = () => {
    setIsFilterOpen((prev) => !prev);
    setIsSortOpen(false);
  };

  const handleSortClick = () => {
    setIsSortOpen((prev) => !prev);
    setIsFilterOpen(false);
  };

  return (
    <div className="flex items-center gap-2 shrink-0">
      {/* Filter */}
      <div>
        <button
          type="button"
          onClick={handleFilterClick}
          aria-expanded={isFilterOpen}
          className={`
            flex items-center gap-2
            px-2.5 py-1.5
            border border-grass-500 rounded-lg
            text-sm text-icons-black
            whitespace-nowrap
            outline-grass-500 cursor-pointer
            ${
              isFilterOpen
                ? 'bg-grass-200'
                : 'bg-white hover:bg-grass-100 focus:bg-grass-100'
            }
          `}
        >
          <span className="relative">
            <FilterSvg className="text-icons-black" />

            {activeFiltersCount > 0 && (
              <span
                className="
                  absolute -top-2 -right-1
                  flex items-center justify-center
                  min-w-[16px] h-4 px-1
                  rounded-full
                  bg-red-600 text-white
                  text-[10px] font-medium
                "
              >
                {activeFiltersCount}
              </span>
            )}
          </span>

          <span>{t('titles.filter')}</span>
        </button>

        <FilterDropdown
          isOpen={isFilterOpen}
          onClose={() => setIsFilterOpen(false)}
          filters={filters}
          onFiltersChange={onFiltersChange}
        />
      </div>

      {/* Sort */}
      <div className="relative">
        <button
          type="button"
          onClick={handleSortClick}
          aria-expanded={isSortOpen}
          className={`
            flex items-center gap-2
            px-2.5 py-1.5
            border border-grass-500 rounded-lg
            text-sm text-icons-black
            whitespace-nowrap
            outline-grass-500 cursor-pointer
            ${
              isSortOpen
                ? 'bg-grass-200'
                : 'bg-white hover:bg-grass-100 focus:bg-grass-100'
            }
          `}
        >
          <SortSvg className="text-icons-black" />

          <span>{t('titles.sort')}</span>
        </button>

        <SortDropdown
          isOpen={isSortOpen}
          onClose={() => setIsSortOpen(false)}
          selectedSort={selectedSort}
          onSortChange={onSortChange}
        />
      </div>
    </div>
  );
};