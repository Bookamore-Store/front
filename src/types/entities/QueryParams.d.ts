import { Nullable } from '@types/utils/Nullable';
import type { OfferSortBy, OfferType } from '@types/entities/Offer';

export type QueryParams = Nullable<{
  page?: string | number;
  size?: string | number;
  sort?: `${OfferSortBy},${'asc' | 'desc'}`;
  genre?: string | string[];
  author?: string[];
  title?: string;
  search?: string;
  condition?: string;
  type?: OfferType[];
  sellerId?: string[];
}>;
