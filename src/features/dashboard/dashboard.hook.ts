import { ambassadorService } from "@/services/ambassdor/ambassdor.service";
import { dashboardService } from "@/services/dashboard/dashboard.service"
import { vendorService } from "@/services/vendor/vendor.service";
import { venueService } from "@/services/venue/venue.service";
import { useQuery } from "@tanstack/react-query"

export const useGetHeroSlides = () => {
    return useQuery({
        queryKey: ['hero-slides'],
        queryFn: dashboardService.getHeroSlides
    })
};

export const useGetVenueDashboard = () => {
    return useQuery({
        queryKey: ['venue-dashboard'],
        queryFn: venueService.getVenueDashboard
    })
}

export const useGetAmbassadorDashboard = () => {
    return useQuery({
        queryKey: ['ambassador-dashboard'],
        queryFn: ambassadorService.getDashboard
    })
}

export const useGetVendorStats = () => {
    return useQuery({
        queryKey: ['vendor-stats'],
        queryFn: vendorService.getDashboardStats
    })
}