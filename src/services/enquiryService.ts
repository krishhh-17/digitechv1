import { apiRequest } from './apiClient';
import type {
  CreateEnquiryPayload,
  CreateEnquiryResponse,
  TrackedEnquiryResponse,
} from '../types/store';

export async function submitEnquiry(
  payload: CreateEnquiryPayload
): Promise<CreateEnquiryResponse> {
  return apiRequest<CreateEnquiryResponse>('/enquiries', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function trackEnquiry(
  referenceId: string,
  email: string
): Promise<TrackedEnquiryResponse> {
  return apiRequest<TrackedEnquiryResponse>(
    `/enquiries/track/${encodeURIComponent(referenceId.trim())}?email=${encodeURIComponent(email.trim())}`
  );
}
