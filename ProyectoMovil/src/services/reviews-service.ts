import type { Review } from "@/src/types";
import { apiGet, apiPost, getValidationMessage } from "@/src/services/api-client";
import {
  mapApiReviewToReview,
  type ApiReview,
} from "@/src/services/api-mappers";
import { getTicketsForUser } from "@/src/services/tickets-service";
import { validateReviewForm } from "@/src/utils/form-validation-helpers";

interface ReviewsResponse {
  data: {
    reviews: ApiReview[];
  };
}

interface ReviewCreateResponse {
  data: {
    review: ApiReview;
  };
}

export async function getReviewsForEvent(eventId: string): Promise<Review[]> {
  try {
    const response = await apiGet<ReviewsResponse>(`/events/${eventId}/reviews`);
    return response.data.reviews.map(mapApiReviewToReview);
  } catch {
    return [];
  }
}

export async function hasUserReviewedEvent(
  userId: string,
  eventId: string,
): Promise<boolean> {
  const reviews = await getReviewsForEvent(eventId);
  return reviews.some((review) => review.userId === userId);
}

export async function addReview(input: {
  userId: string;
  eventId: string;
  rating: number;
  comment: string;
}): Promise<{ success: true; review: Review } | { success: false; error: string }> {
  const validation = validateReviewForm(input.rating, input.comment);
  if (validation.rating) {
    return { success: false, error: validation.rating };
  }
  if (validation.comment) {
    return { success: false, error: validation.comment };
  }

  try {
    const response = await apiPost<ReviewCreateResponse>("/reviews", {
      evento_id: Number(input.eventId),
      calificacion: Math.min(5, Math.max(1, Math.round(input.rating))),
      comentario: input.comment.trim(),
    });

    return {
      success: true,
      review: mapApiReviewToReview(response.data.review),
    };
  } catch (error) {
    return {
      success: false,
      error: getValidationMessage(error, "No se pudo publicar la reseña."),
    };
  }
}

export async function userCanReviewEvent(
  userId: string,
  eventId: string,
): Promise<boolean> {
  const tickets = await getTicketsForUser(userId);
  const hasTicket = tickets.some((ticket) => ticket.eventId === eventId);
  if (!hasTicket) {
    return false;
  }
  return !(await hasUserReviewedEvent(userId, eventId));
}
