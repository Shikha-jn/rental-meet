import { privateClient } from "@/lib/apiClient"

export const notificationService = {
    getNotifications: async () => {
        const response = await privateClient.get('/notifications');
        return response.data;
    }
}