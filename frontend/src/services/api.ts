import axios from 'axios';
import { ApiResponse, PaginatedResponse, ApplicationCase } from '../types';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5001/api';

// Create axios instance
const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to add auth token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor for error handling
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Token expired or invalid
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// Auth API
export const authAPI = {
  sendSMS: (phone: string) => 
    api.post<ApiResponse<{ code: string }>>('/auth/send-sms', { phone }),
  
  loginWithSMS: (phone: string, code: string) =>
    api.post<ApiResponse<{ user: any; token: string }>>('/auth/login-sms', { phone, code }),
  
  loginWithPassword: (phone: string, password: string) =>
    api.post<ApiResponse<{ user: any; token: string }>>('/auth/login-password', { phone, password }),
  
  register: (phone: string, password: string, code: string) =>
    api.post<ApiResponse<{ user: any; token: string }>>('/auth/register', { phone, password, code }),
};

// Universities API
export const universitiesAPI = {
  getAll: (params?: {
    page?: number;
    limit?: number;
    search?: string;
    country?: string;
    ranking?: string;
    type?: string;
    region?: string;
    continent?: string;
  }) => api.get<PaginatedResponse<any>>('/universities', { params }),
  
  getById: (id: string) =>
    api.get<ApiResponse<any>>(`/universities/${id}`),
  
  getMajors: (id: string, params?: {
    page?: number;
    limit?: number;
    degree?: string;
    category?: string;
  }) => api.get<PaginatedResponse<any>>(`/universities/${id}/majors`, { params }),
  
  getCountries: () =>
    api.get<ApiResponse<string[]>>('/universities/meta/countries'),
  
  getRegions: () =>
    api.get<ApiResponse<string[]>>('/universities/meta/regions'),
  
  getContinents: () =>
    api.get<ApiResponse<string[]>>('/universities/meta/continents'),
  
  getTypes: () =>
    api.get<ApiResponse<string[]>>('/universities/meta/types'),
};

// Majors API
export const majorsAPI = {
  getAll: (params?: {
    page?: number;
    limit?: number;
    search?: string;
    universityId?: string;
    degree?: string;
    category?: string;
  }) => api.get<PaginatedResponse<any>>('/majors', { params }),
  
  getById: (id: string) =>
    api.get<ApiResponse<any>>(`/majors/${id}`),
  
  getCategories: () =>
    api.get<ApiResponse<string[]>>('/majors/meta/categories'),
};

// Cases API
export const casesAPI = {
  getAll: (params?: {
    page?: number;
    limit?: number;
    universityId?: string;
    majorId?: string;
    result?: string;
    year?: string;
    degree?: string;
    country?: string;
    background?: string;
    difficulty?: string;
    search?: string;
  }) => api.get<PaginatedResponse<ApplicationCase>>('/cases', { params }),
  
  getById: (id: string) =>
    api.get<ApiResponse<ApplicationCase>>(`/cases/${id}`),
  
  getStats: () =>
    api.get<ApiResponse<any>>('/cases/meta/stats'),
  
  getFilters: () =>
    api.get<ApiResponse<any>>('/cases/meta/filters'),
  
  getSimilar: (id: string) =>
    api.get<ApiResponse<ApplicationCase[]>>(`/cases/${id}/similar`),
};

// Advisors API
export const advisorsAPI = {
  getAll: (params?: {
    page?: number;
    limit?: number;
    specialty?: string;
  }) => api.get<PaginatedResponse<any>>('/advisors', { params }),
};

// Articles API
export const articlesAPI = {
  getAll: (params?: {
    page?: number;
    limit?: number;
    category?: string;
    search?: string;
    tag?: string;
  }) => api.get<PaginatedResponse<any>>('/articles', { params }),
  
  getById: (id: string) =>
    api.get<ApiResponse<any>>(`/articles/${id}`),
};

export default api;