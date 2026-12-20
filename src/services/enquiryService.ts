import { apiRequest } from './apiClient';
import type { CreateEnquiryPayload, CreateEnquiryResponse } from '../types/store';

export async function submitEnquiry(
  payload: CreateEnquiryPayload
): Promise<CreateEnquiryResponse> {
  return apiRequest<CreateEnquiryResponse>('/enquiries', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}
