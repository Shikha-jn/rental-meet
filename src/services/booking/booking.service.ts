import { privateClient, publicClient } from "@/lib/apiClient"
import { CreateBookingPayload, CreateServiceBookingPayload, GetBookingParams, GetOfflineBookingParams, ModifyBookingPayload } from "./booking.type"

export const bookingService = {
    getMyBookings: async (params: GetBookingParams) => {
        const response = await privateClient.get('/bookings', { params });
        return response.data;
    },
    getMyEnquires: async () => {
        const response = await privateClient.get('/bookings/venue-enquiries/my');
        return response.data;
    },
    getMyServiceBookings: async () => {
        const response = await privateClient.get('/customer/service-bookings');
        return response.data;
    },
    getBookingDetail: async (id: string) => {
        const response = await privateClient.get(`/bookings/${id}`);
        return response.data
    },
    getTerms: async () => {
        const response = await privateClient.get('/terms');
        return response.data;
    },
    getPublicPlatformSettings: async () => {
        const response = await publicClient.get('/venues/platform-settings/public');
        return response.data
    },
    createBooking: async (data: CreateBookingPayload) => {
        const response = await privateClient.post('/bookings', data);
        return response.data
    },
    modifyBooking: async (data: ModifyBookingPayload, id: string) => {
        const response = await privateClient.put(`/bookings/${id}/modify`, data);
        return response.data
    },
    cancelBooking: async (id: string, reason: string) => {
        const response = await privateClient.put(`/bookings/${id}/cancel`, { reason });
        return response.data
    },
    updateStatus: async (id: string, status: string) => {
        const response = await privateClient.put(`/bookings/${id}/status`, { status });
        return response.data;
    },
    approveSoon: async (id: string) => {
        const response = await privateClient.put(`/bookings/${id}/approve-soon`);
        return response.data
    },

    //Service booking api's
    createServiceBooking: async (data: CreateServiceBookingPayload) => {
        const response = await privateClient.post('/service-booking', data);
        return response.data;
    },

    //Offline booking api's
    getOfflineBookingStats: async () => {
        const response = await privateClient.get('/offline-bookings/stats');
        return response.data;
    },
    getOfflineBookings: async (params: GetOfflineBookingParams) => {
        const response = await privateClient.get('/offline-bookings', { params });
        return response.data;
    }
}