import { privateClient } from "@/lib/apiClient"

export const subscriptionService = {
    getSubscriptionStatus: async () => {
        const response = await privateClient.get('/subscription/my-status');
        return response.data;
    },
    getPlans: async () => {
        const response = await privateClient.get('/subscription/plans');
        return response.data;
    }
}