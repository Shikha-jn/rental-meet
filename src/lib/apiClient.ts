import axios, { AxiosInstance } from 'axios';
import env from '@config/env';
import useAuthStore from '@/store/authStore';
import { ApiError } from '@/types/ApiError';

const client = () => axios.create({
    baseURL: env.API_URL,
    headers: {
        'Content-Type': 'application/json'
    },
    timeout: 5000
});

const setupInterceptors = (client: AxiosInstance, isPrivete: boolean) => {
    client.interceptors.request.use(
        (config) => {
            if (isPrivete) {
                const token = useAuthStore.getState().token;

                if (token) config.headers.Authorization = `Bearer ${token}`;
            }
            return config;
        },
        (error) => Promise.reject(error)
    )

    client.interceptors.response.use(
        (response) => response,
        (error) => {
            const status = error?.response?.status;

            const message = error?.response?.data?.message || error?.message || 'Something went wrong';

            const formattedError: ApiError = {
                status,
                message,
                data: error?.response?.data
            }

            return Promise.reject(formattedError);
        }
    )
}

export const publicClient = client();
setupInterceptors(publicClient, false);

export const privateClient = client();
setupInterceptors(privateClient, true);