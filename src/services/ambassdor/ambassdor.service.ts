import { privateClient, publicClient } from "@/lib/apiClient";
import { AmbassadorRegistrationPayload, RequestPayoutPayload, UpdateAmbassadorProfilePayload } from "./ambassdor.type";

export const ambassadorService = {
    register: async (data: AmbassadorRegistrationPayload) => {
        const response = await publicClient.post('/ambassador/apply', data);
        return response.data;
    },
    getDashboard: async () => {
        const response = await privateClient.get('/ambassador/dashboard');
        return response.data;
    },
    getProfile: async () => {
        const response = await privateClient.get('/ambassador/profile');
        return response.data;
    },
    getMyVenues: async () => {
        const response = await privateClient.get('/ambassador/venues');
        return response.data;
    },
    getAmbassadorBookings: async () => {
        const response = await privateClient.get('/ambassador/bookings');
        return response.data;
    },
    getEarnings: async () => {
        const response = await privateClient.get('/ambassador/earnings');
        return response.data
    },
    getPayouts: async () => {
        const response = await privateClient.get('/ambassador/payouts');
        return response.data;
    },
    requestPayout: async (data: RequestPayoutPayload) => {
        const response = await privateClient.post('/ambassador/payouts/request', data);
        return response.data;
    },
    updateProfile: async (data: UpdateAmbassadorProfilePayload) => {
        const resposne = await privateClient.put('/ambassador/profile', data);
        return resposne.data
    }
}