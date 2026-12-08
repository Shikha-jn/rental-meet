import { venueService } from "@/services/venue/venue.service"
import { getMediaPostParams, GetOwnerPaymentsParams, getVenueParamList } from "@/services/venue/venue.type"
import { useMutation, useQuery } from "@tanstack/react-query"

export const useGetVenueTypes = () => {
    return useQuery({
        queryKey: ['venue-key'],
        queryFn: venueService.getVenueTypes
    })
}

export const useGetAllVenues = (options: getVenueParamList) => {
    return useQuery({
        queryKey: ['venues', options],
        queryFn: () => venueService.getVenues(options),
        enabled: !!options
    })
}

export const useGetVenueBlockedDates = (sku: string) => {
    return useQuery({
        queryKey: ['venue-blocked-dates', sku],
        queryFn: () => venueService.getVenueBlockedDates(sku),
        enabled: !!sku
    })
};

export const useGetVenueDetail = (sku: string) => {
    return useQuery({
        queryKey: ['venue-detail', sku],
        queryFn: () => venueService.getVenueDetail(sku),
        enabled: !!sku
    })
}

export const useGetVenueCoupon = (id: string) => {
    return useQuery({
        queryKey: ['venue-coupon', id],
        queryFn: () => venueService.getVenueCoupon(id),
        enabled: !!id
    })
};

export const useGetVenueMediaProfile = (sku: string) => {
    return useQuery({
        queryKey: ['venue-media-profile', sku],
        queryFn: () => venueService.getVenueMediaProfile(sku),
        enabled: !!sku,
    })
};

export const useGetVenuePosts = (sku: string, options: getMediaPostParams) => {
    return useQuery({
        queryKey: ['venue-posts', sku, options],
        queryFn: () => venueService.getVenuePosts(sku, options),
        enabled: !!sku,
    })
};

export const useGetVenueReview = (id: string) => {
    return useQuery({
        queryKey: ['venue-posts', id],
        queryFn: () => venueService.getVenueReviews(id),
        enabled: !!id
    })
};

export const useGetOwnerVenue = () => {
    return useQuery({
        queryKey: ['owner-venues'],
        queryFn: venueService.getOwnerVenue
    })
}

export const useGetOwnerEnquiries = () => {
    return useQuery({
        queryKey: ['owner-enquiry'],
        queryFn: venueService.getOwnerEnquiries
    })
}

export const useGetOwnerPayments = (options: GetOwnerPaymentsParams) => {
    return useQuery({
        queryKey: ['owner-payments', options],
        queryFn: () => venueService.getOwnerPayments(options)
    })
}

export const useGetVenueQuotationDownloads = () => {
    return useQuery({
        queryKey: ['venue-quotations'],
        queryFn: venueService.getVenueQuotationDownloads
    })
}

export const useGetOwnerCoupons = () => {
    return useQuery({
        queryKey: ['venue-coupons'],
        queryFn: venueService.getOwnerCoupons
    })
}

export const useCreateVenue = () => {
    return useMutation({
        mutationFn: venueService.createVenue
    })
}