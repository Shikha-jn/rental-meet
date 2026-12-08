import { privateClient, publicClient } from "@/lib/apiClient";
import { CreateCouponPayload, getVendorParamList, getVendorPaymentsParams, UpateVendorProfilePayload } from "./vendor.type";

export const vendorService = {
    getAllServices: async (params: getVendorParamList) => {
        const response = await publicClient.get('/vendor-services', { params });
        return response.data;
    },
    getServiceDetail: async (slug: string) => {
        const response = await publicClient.get(`vendor-services/slug/${slug}`);
        return response.data;
    },
    getServiceCoupon: async (id: string) => {
        const params = {
            serviceId: id
        }
        const response = await publicClient.get(`/service-coupons`, { params });
        return response.data;
    },
    getServicePlatformSettings: async () => {
        const response = await publicClient.get('/service-platform-settings');
        return response.data;
    },
    getMyProfile: async () => {
        const response = await privateClient.get('/vendor/profile');
        return response.data;
    },
    getDashboardStats: async () => {
        const response = await privateClient.get('/vendor/stats');
        return response.data
    },
    getMyServices: async () => {
        const response = await privateClient.get('/vendor/services');
        return response.data;
    },
    getMyBookings: async () => {
        const response = await privateClient.get('/vendor/service-bookings');
        return response.data
    },
    getMyCustomers: async () => {
        const response = await privateClient.get('/vendor/customers');
        return response.data;
    },
    getVendorCoupons: async () => {
        const resposne = await privateClient.get('/vendor/service-coupons');
        return resposne.data;
    },
    getServiceQuotationDownloads: async () => {
        const response = await privateClient.get('/vendor/service-quotation-downloads');
        return response.data;
    },
    getVendorPayments: async (params: getVendorPaymentsParams) => {
        const response = await privateClient.get('/vendor/payments', { params });
        return response.data;
    },
    createServiceCoupon: async (data: CreateCouponPayload) => {
        const response = await privateClient.post('/vendor/service-coupons', data);
        return response.data;
    },
    updateVendorProfile: async (data: UpateVendorProfilePayload) => {
        const respone = await privateClient.put('/vendor/profile', data);
        return respone.data;
    }
}