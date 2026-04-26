export interface Establishment {
  id: string;
  name: string;
  document: string;
  address: string | null;
  timezone: string;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CreateEstablishmentRequest {
  name: string;
  document: string;
  address?: string | null;
  timezone?: string | null;
}

export interface UpdateEstablishmentRequest {
  name: string;
  address?: string | null;
  timezone?: string | null;
  active: boolean;
}

export interface PageResponse<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  number: number;
  size: number;
  first: boolean;
  last: boolean;
}

export interface ApiError {
  timestamp: string;
  status: number;
  error: string;
  code: string;
  message: string;
  path: string;
  details?: Array<{ field: string; message: string }>;
}
