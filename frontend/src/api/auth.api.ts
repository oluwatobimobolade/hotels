import apiClient from './client';
import type { ApiResponse, LoginResponse, User } from '@/types';

export const authApi = {
    login: async (email: string, password: string): Promise<LoginResponse> => {
        const response = await apiClient.post<ApiResponse<LoginResponse>>(
            '/auth/login',
            { email, password }
        );
        return response.data.data!;
    },

    getProfile: async (): Promise<User> => {
        const response = await apiClient.get<ApiResponse<User>>('/auth/me');
        return response.data.data!;
    },

    logout: () => {
        localStorage.removeItem('token');
    },
};
