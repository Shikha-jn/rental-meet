import { publicClient } from "@/lib/apiClient"

export const dashboardService = {
    getHeroSlides: async () => {
        const response = await publicClient.get('/hero-slides');
        return response.data;
    },

}