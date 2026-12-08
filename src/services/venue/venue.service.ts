import { privateClient, publicClient } from "@/lib/apiClient"
import { AmbassadorAddVenuePayload, CreateVenuePayload, getMediaPostParams, GetOwnerPaymentsParams, getVenueParamList } from "./venue.type";

export const venueService = {
    //Public Api's
    getVenueTypes: async () => {
        const response = await publicClient.get('/venue-types');
        return response.data;
    },
    getVenues: async (params: getVenueParamList) => {
        const response = await publicClient.get('/venues', { params });
        return response.data;
    },
    getVenueBlockedDates: async (sku: string) => {
        const response = await publicClient.get(`/booking/booked-dates/${sku}`);
        return response.data;
    },
    getVenueDetail: async (sku: string) => {
        const response = await publicClient.get(`/venues/sku/${sku}`);
        return response.data;
    },
    getVenueCoupon: async (id: string) => {
        const response = await publicClient.get(`/venues/${id}/coupons`);
        return response.data;
    },
    getVenueMediaProfile: async (sku: string) => {
        const response = await publicClient.get(`/media-profile/venue/${sku}`);
        return response.data;
    },
    getVenuePosts: async (sku: string, params: getMediaPostParams) => {
        const response = await publicClient.get(`/media-profile/venue/${sku}/posts`, { params });
        return response.data;
    },
    getVenueReviews: async (id: string) => {
        const response = await publicClient.get(`/venues/${id}/reviews`);
        return response.data;
    },
    //Venue Api's
    getVenueDashboard: async () => {
        const response = await privateClient.get('/owner/dashboard');
        return response.data;
    },
    getOwnerVenue: async () => {
        const response = await privateClient.get('/owner/venues');
        return response.data;
    },
    getMediaProfileStats: async () => {
        const response = await privateClient.get('/media-profile/owner/analytics');
        return response.data;
    },
    getVenueCustomers: async () => {
        const response = await privateClient.get('/owner/customers');
        return response.data;
    },
    getOwnerEnquiries: async () => {
        const response = await privateClient.get('/owner/enquiries');
        return response.data;
    },
    getOwnerPayments: async (params: GetOwnerPaymentsParams) => {
        const response = await privateClient.get('/owner/payments', { params });
        return response.data;
    },
    getVenueQuotationDownloads: async () => {
        const response = await privateClient.get('/owner/quotation-downloads');
        return response.data;
    },
    getOwnerCoupons: async () => {
        const response = await privateClient.get('/owner/coupons');
        return response.data;
    },
    createVenue: async (data: AmbassadorAddVenuePayload | CreateVenuePayload) => {
        const response = await privateClient.post('/venues', data);
        return response.data;
    }
}