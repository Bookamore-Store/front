
import { useState, useEffect, useCallback, useRef } from 'react';
import { useParams, useNavigate } from 'react-router';
import { useDispatch, useSelector } from 'react-redux';
import { toast } from 'react-hot-toast';
import { useTranslation } from 'react-i18next';
import {
  useAddOfferWithBookMutation,
  useGetOfferWithBookByIdQuery,
  useUpdateOfferByIdMutation,
  OffersApi,
} from '@app/store/api/OffersApi';
import { useUpdateBookByIdMutation } from '@app/store/api/BooksApi';
import {
  useDeleteImageByIdMutation,
  useUploadImageMutation,
} from '@app/store/api/ImagesApi';
import type { OrderedPhoto } from '@/shared/components/UploadPhoto/UploadPhoto';
import type { RootState } from '@/app/store/store';
import type { image as BookImage } from '@/types/entities/Book.d.ts';
import type { OfferType, OfferStatus } from '@/types/entities/Offer.d.ts';
import type { OfferWithBookRequest } from '@/types/entities/OfferWithBook.d.ts';
import type { OfferFormData, OfferFormErrors } from '../types';
import { validateOfferForm } from '../validateOfferForm';

const getErrorStatus = (error: unknown) => {
  if (
    error &&
    typeof error === 'object' &&
    'status' in error
  ) {
    return error.status;
  }

  return undefined;
};

const isConfirmedRequestRejection = (error: unknown): boolean => {
  const status = getErrorStatus(error);

  return (
    typeof status === 'number' &&
    [400, 401, 403, 413, 415, 422].includes(status)
  );
};

export const createInitialFormData = (): OfferFormData => ({
  title: '',
  author: '',
  condition: '',
  dealType: 'SELL' as OfferType,
  price: '',
  description: '',
  photos: [],
  genres: [],
});

export const useOfferForm = () => {
    const { t } = useTranslation();
  const { offerId } = useParams<{ offerId: string }>();

  const {
    currentData: offer,
    isLoading,
    error,
  } = useGetOfferWithBookByIdQuery(offerId || '', {
    skip: !offerId,
  });

  const mode: 'edit' | 'create' = offerId ? 'edit' : 'create';

  const navigate = useNavigate();
  const dispatch = useDispatch();

  const [addOfferWithBook, { isLoading: isCreatingOffer }] =
    useAddOfferWithBookMutation();

  const [updateOfferById, { isLoading: isUpdatingOffer }] =
    useUpdateOfferByIdMutation();

  const [updateBookById] = useUpdateBookByIdMutation();
  const [uploadImage] = useUploadImageMutation();
  const [deleteImageById] = useDeleteImageByIdMutation();

  const user = useSelector((state: RootState) => state.auth.user);

  const [isPublishing, setIsPublishing] = useState(false);

  const isSubmitting =
    isPublishing || isCreatingOffer || isUpdatingOffer;

  const [formData, setFormData] = useState<OfferFormData>(
    createInitialFormData()
  );

  const [errors, setErrors] = useState<OfferFormErrors>({});
  const [existingImages, setExistingImages] = useState<BookImage[]>([]);
  const [imageOrder, setImageOrder] = useState<OrderedPhoto[]>([]);
  const [removedImageIds, setRemovedImageIds] = useState<string[]>([]);

  const isSubmittingRef = useRef(false);
  const initializedFormRef = useRef<string | null>(null);
  const uncertainRequestRef = useRef(false);

  const createdOfferRef = useRef<{
    offerId: string;
    bookId: string;
  } | null>(null);

  const uploadedImageIdsRef = useRef<Map<File, string>>(new Map());
  const deletedImageIdsRef = useRef<Set<string>>(new Set());
  const initialImagesRef = useRef<BookImage[]>([]);

  useEffect(() => {
    const formKey = offerId || 'create';

    if (initializedFormRef.current === formKey) return;

    if (offerId && (!offer || String(offer.id) !== offerId)) {
      return;
    }

    initializedFormRef.current = formKey;

    createdOfferRef.current = null;
    uncertainRequestRef.current = false;

    uploadedImageIdsRef.current.clear();
    deletedImageIdsRef.current.clear();

    setErrors({});
    setRemovedImageIds([]);

    if (offerId && offer) {
      const images = offer.book.images || [];

      initialImagesRef.current = images;

      setFormData({
        title: offer.book.title,
        author: offer.book.authors[0] || '',
        condition: offer.book.condition,
        dealType: offer.type,
        price: offer.price.toString(),
        description: offer.book.description,
        photos: [],
        genres: offer.book.genres,
      });

      setExistingImages(images);

      setImageOrder(
        images.map((image) => ({
          type: 'existing',
          image,
        }))
      );
    } else {
      initialImagesRef.current = [];

      setFormData(createInitialFormData());
      setExistingImages([]);
      setImageOrder([]);
    }
  }, [offer, offerId]);

  const handleInputChange = useCallback(
    <K extends keyof OfferFormData>(
      field: K,
      value: OfferFormData[K]
    ) => {
      if (isSubmittingRef.current) return;

      const nextFormData = {
        ...formData,
        [field]: value,
      };

      setFormData(nextFormData);

      if (
        field === 'title' ||
        field === 'author' ||
        field === 'condition' ||
        field === 'price' ||
        field === 'description' ||
        field === 'genres'
      ) {
        const errorField = field as keyof OfferFormErrors;

        if (errors[errorField]) {
          const validationErrors = validateOfferForm(nextFormData);

          setErrors((prev) => ({
            ...prev,
            [errorField]: validationErrors[errorField],
          }));
        }
      }
    },
    [formData, errors]
  );

  const handleInputBlur = (field: keyof OfferFormErrors) => {
    const validationErrors = validateOfferForm(formData);

    setErrors((prev) => ({
      ...prev,
      [field]: validationErrors[field],
    }));
  };

  const handlePhotosChange = useCallback((photos: File[]) => {
    if (isSubmittingRef.current) return;

    setFormData((prev) => ({
      ...prev,
      photos,
    }));
  }, []);

  const handleExistingImagesChange = useCallback(
    (images: BookImage[]) => {
      if (isSubmittingRef.current) return;

      const removedIds = initialImagesRef.current
        .filter(
          (image) =>
            !images.some(
              (nextImage) => nextImage.id === image.id
            )
        )
        .map((image) => image.id);

      setExistingImages(images);
      setRemovedImageIds(removedIds);
    },
    []
  );

  const handleImagesOrderChange = useCallback(
    (images: OrderedPhoto[]) => {
      if (isSubmittingRef.current) return;

      setImageOrder(images);
    },
    []
  );

  const removeBookImages = async (imageIds: string[]) => {
    const idsToDelete = [...new Set(imageIds)].filter(
      (id) => !deletedImageIdsRef.current.has(id)
    );

    for (const id of idsToDelete) {
      try {
        await deleteImageById(id).unwrap();
      } catch (error) {
        if (getErrorStatus(error) !== 404) {
          throw error;
        }
      }

      deletedImageIdsRef.current.add(id);
    }
  };

  const uploadImagesAndSaveOrder = async (
    bookId: string,
    orderedPhotos: OrderedPhoto[]
  ) => {
    const uploadedImageIds = uploadedImageIdsRef.current;

    // Remove photos uploaded during a previous attempt
    // if the user has since removed them from the form.
    const selectedFiles = new Set(
      orderedPhotos.flatMap((item) =>
        item.type === 'new' ? [item.file] : []
      )
    );

    for (const [file, imageId] of uploadedImageIds) {
      if (!selectedFiles.has(file)) {
        await removeBookImages([imageId]);
        uploadedImageIds.delete(file);
      }
    }

    // Upload only photos that have not been confirmed yet.
    for (const [imageOrder, item] of orderedPhotos.entries()) {
      if (
        item.type !== 'new' ||
        uploadedImageIds.has(item.file)
      ) {
        continue;
      }

      if (!navigator.onLine) {
        throw new Error('No internet connection.');
      }

      try {
        const result = await uploadImage({
          file: item.file,
          entityType: 'BOOK',
          entityId: bookId,
          imageOrder,
        }).unwrap();

        if (result.id == null || String(result.id) === '') {
          uncertainRequestRef.current = true;

          throw new Error('Missing uploaded image ID.');
        }

        uploadedImageIds.set(
          item.file,
          String(result.id)
        );
      } catch (error) {
        if (!isConfirmedRequestRejection(error)) {
          uncertainRequestRef.current = true;
        }

        throw error;
      }
    }

    // Save the final image order only after all uploads succeed.
    const orderedImageIds = orderedPhotos.map((item) => {
      if (item.type === 'existing') {
        return item.image.id;
      }

      const imageId = uploadedImageIds.get(item.file);

      if (!imageId) {
        throw new Error('Missing uploaded image ID.');
      }

      return imageId;
    });

    await updateBookById({
      id: bookId,
      book: {
        imageOrder: orderedImageIds,
      },
    }).unwrap();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!user || isSubmittingRef.current) return;

    if (offerId && !offer) return;

    if (uncertainRequestRef.current) {
      toast.error(t('sellBook.submission.retryBlocked'));
      return;
    }


   if (!navigator.onLine) {
     toast.error(t('sellBook.submission.offline'));
     return;
    }

    const validationErrors = validateOfferForm(formData);

    setErrors(validationErrors);

    if (
      Object.values(validationErrors).some(Boolean) ||
      !formData.condition
    ) {
      return;
    }

    isSubmittingRef.current = true;
    setIsPublishing(true);

    try {
      const bookData = {
        title: formData.title,
        yearOfRelease:
          offer?.book.yearOfRelease ||
          new Date().getFullYear(),
        description: formData.description,
        condition: formData.condition,
        authors: [formData.author],
        genres: formData.genres,
      };

      const offerData = {
        type: formData.dealType,
        description: formData.description,
        price: parseFloat(formData.price),
        previewImage: formData.photos[0] || null,
        sellerId: user.id,
      };

      let targetOfferId: string;
      let targetBookId: string;

      if (offerId && offer) {
        // Edit an existing offer.
        targetOfferId = String(offer.id);
        targetBookId = String(offer.book.id);

        await updateOfferById({
          id: offer.id,
          offer: {
            ...offerData,
            status: offer.status,
            bookId: offer.book.id,
          },
        }).unwrap();

        await updateBookById({
          id: targetBookId,
          book: bookData,
        }).unwrap();
      } else if (createdOfferRef.current) {
        // Resume a partially completed creation.
        // Do not create another offer.
        targetOfferId = createdOfferRef.current.offerId;
        targetBookId = createdOfferRef.current.bookId;

        await updateOfferById({
          id: targetOfferId,
          offer: {
            ...offerData,
            status: 'OPEN' as OfferStatus,
            bookId: targetBookId,
          },
        }).unwrap();

        await updateBookById({
          id: targetBookId,
          book: bookData,
        }).unwrap();
      } else {
        // Create a new offer only once per confirmed operation.
        const offerWithBookRequest: OfferWithBookRequest = {
          ...offerData,
          status: 'OPEN' as OfferStatus,
          book: {
            ...bookData,
            images: [],
          },
        };

        try {
          const result = await addOfferWithBook(
            offerWithBookRequest
          ).unwrap();

          if (
            result.id == null ||
            result.book?.id == null ||
            String(result.id) === '' ||
            String(result.book.id) === ''
          ) {
            uncertainRequestRef.current = true;

            throw new Error('Missing created offer or book ID.');
          }

          createdOfferRef.current = {
            offerId: String(result.id),
            bookId: String(result.book.id),
          };
        } catch (error) {
          if (!isConfirmedRequestRejection(error)) {
            uncertainRequestRef.current = true;
          }

          throw error;
        }

        targetOfferId = createdOfferRef.current.offerId;
        targetBookId = createdOfferRef.current.bookId;
      }

      await removeBookImages(removedImageIds);

      await uploadImagesAndSaveOrder(
        targetBookId,
        imageOrder
      );

      dispatch(
        OffersApi.util.invalidateTags([
          { type: 'Offer', id: targetOfferId },
          { type: 'Offer', id: 'LIST' },
        ])
      );

     toast.success(
       t(
         mode === 'edit'
           ? 'sellBook.submission.updateSuccess'
           : 'sellBook.submission.createSuccess'
       )
     );

      navigate(`/offers/${targetOfferId}`);
    } catch (error) {
      console.error('Error saving offer:', error);

      if (uncertainRequestRef.current) {
        toast.error(t('sellBook.submission.uncertainResult'));
      } else if (createdOfferRef.current || offerId) {
        toast.error(t('sellBook.submission.partiallySaved'));
      } else {
        toast.error(t('sellBook.submission.createFailed'));
      }
    } finally {
      isSubmittingRef.current = false;
      setIsPublishing(false);
    }
  };

  return {
    mode,
    formData,
    errors,
    existingImages,
    isLoading,
    error,
    offer,
    isSubmitting,
    handleInputChange,
    handleInputBlur,
    handlePhotosChange,
    handleExistingImagesChange,
    handleImagesOrderChange,
    handleSubmit,
  };
};
