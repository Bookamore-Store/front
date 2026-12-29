import { useTranslation } from 'react-i18next';
import { useGenres } from '@/shared/hooks/useGenres';
import { CrossSvg } from '../icons/CrossSvg';

import type { FilterState } from '@shared/ui/dropdowns/FilterDropdown';

type ActiveFilterChipsProps = {
  filters: FilterState;
  onFiltersChange: (filters: FilterState) => void;
};

export const ActiveFilterChips = ({
  filters,
  onFiltersChange,
}: ActiveFilterChipsProps) => {
  const { t } = useTranslation();
  const { getGenreLabel } = useGenres();

  const conditionLabels = {
    new: t('condition.NEW'),
    asNew: t('condition.AS_NEW'),
    used: t('condition.USED'),
    any: t('condition.ANY'),
  };

  const chips: {
    id: string;
    label: string;
    onRemove: () => void;
  }[] = [];

  // Condition filter
  if (filters.condition !== 'any') {
    chips.push({
      id: 'condition',
      label: conditionLabels[filters.condition],
      onRemove: () =>
        onFiltersChange({
          ...filters,
          condition: 'any',
        }),
    });
  }

  // Type of deal filter
  if (filters.typeOfDeal !== 'both') {
    chips.push({
      id: 'typeOfDeal',
      label: t(`typeOfDeal.${filters.typeOfDeal}`),
      onRemove: () =>
        onFiltersChange({
          ...filters,
          typeOfDeal: 'both',
        }),
    });
  }

  // Category filters
  filters.categories.forEach((categoryId) => {
    chips.push({
      id: `category-${categoryId}`,
      label: getGenreLabel(categoryId),
      onRemove: () =>
        onFiltersChange({
          ...filters,
          categories: filters.categories.filter(
            (id) => id !== categoryId
          ),
        }),
    });
  });

  if (chips.length === 0) return null;

  return (
    <div className="flex flex-wrap items-center gap-2 mb-4">
      {chips.map(({ id, label, onRemove }) => (
        <button
          key={id}
          type="button"
          onClick={onRemove}
          aria-label={`${t('common.remove', {
            defaultValue: 'Remove',
          })}: ${label}`}
          className="
            flex items-center gap-2
            px-3 py-2
            border border-gray-300
            rounded-xl
            bg-white
            text-xs text-text-black
            hover:bg-grass-100
            outline-grass-500
            cursor-pointer
          "
        >
          <CrossSvg className="w-3 h-3 text-icons-black" />

          <span>{label}</span>
        </button>
      ))}
    </div>
  );
};