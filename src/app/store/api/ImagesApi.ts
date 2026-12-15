import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';
import type { RootState } from '../store';
import { setLanguageHeader } from '@/shared/helpers/setLanguageHeader';

export interface UploadImageRequest {
  file: File;
  entityType: 'BOOK' | 'USER';
  entityId?: number | string;
  imageOrder?: number;
  description?: string;
}

export interface ImageResponse {
  id: string;
  path: string;
  description?: string;
}

export const ImagesApi = createApi({
  reducerPath: 'imagesApi',
  baseQuery: fetchBaseQuery({
    baseUrl: `${import.meta.env.VITE_BASE_API_URL || '/api/v1'}/images`,
    prepareHeaders: (headers, { getState }) => {
      const state = getState() as RootState;
      const token = state.auth.token;

      if (token) {
        headers.set('authorization', `Bearer ${token}`);
      }

      setLanguageHeader(headers);

      return headers;
    },
  }),
  endpoints: (build) => ({
    uploadImage: build.mutation<ImageResponse, UploadImageRequest>({
      query: (request) => {
        const formData = new FormData();
        formData.append('file', request.file);
        formData.append('entityType', request.entityType);

        if (request.entityId !== undefined) {
          formData.append('entityId', String(request.entityId));
        }

        if (request.imageOrder !== undefined) {
          formData.append('orderIndex', String(request.imageOrder));
        }

        if (request.description) {
          formData.append('description', request.description);
        }

        return {
          url: '',
          method: 'POST',
          body: formData,
        };
      },
    }),
    deleteImageById: build.mutation<void, string>({
      query: (id) => ({
        url: `/${id}`,
        method: 'DELETE',
      }),
    }),
  }),
});

export const { useUploadImageMutation, useDeleteImageByIdMutation } = ImagesApi;