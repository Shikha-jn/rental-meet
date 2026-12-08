import { vendorService } from "@/services/vendor/vendor.service";
import { getVendorParamList, getVendorPaymentsParams } from "@/services/vendor/vendor.type";
import { useMutation, useQuery } from "@tanstack/react-query";

export const useGetAllServices = (options: getVendorParamList) => {
    return useQuery({
        queryKey: ['vendor-services', options],
        queryFn: () => vendorService.getAllServices(options),
        enabled: !!options
    })
}

export const useGetServiceDetail = (slug: string) => {
    return useQuery({
        queryKey: ['service-detail', slug],
        queryFn: () => vendorService.getServiceDetail(slug),
        enabled: !!slug
    })
}

export const useGetServiceCoupon = (id: string) => {
    return useQuery({
        queryKey: ['service-coupon', id],
        queryFn: () => vendorService.getServiceCoupon(id),
        enabled: !!id
    })
}

export const useGetServicePlatformSettings = () => {
    return useQuery({
        queryKey: ['service-platform-setting'],
        queryFn: () => vendorService.getServicePlatformSettings()
    })
}

export const useGetVendorProfile = () => {
    return useQuery({
        queryKey: ['vendor-profile'],
        queryFn: vendorService.getMyProfile
    })
}

export const useGetVendorServices = () => {
    return useQuery({
        queryKey: ['vendor-services'],
        queryFn: vendorService.getMyServices
    })
}

export const useGetVendorBookings = () => {
    return useQuery({
        queryKey: ['vendor-bookings'],
        queryFn: vendorService.getMyBookings
    })
}

export const useGetVendorCustomers = () => {
    return useQuery({
        queryKey: ['vendor-customers'],
        queryFn: vendorService.getMyCustomers
    })
}

export const useGetVendorCoupons = () => {
    return useQuery({
        queryKey: ['vendor-coupons'],
        queryFn: vendorService.getVendorCoupons
    })
}

export const useGetVendorPayments = (options: getVendorPaymentsParams) => {
    return useQuery({
        queryKey: ['vendor-payments', options],
        queryFn: () => vendorService.getVendorPayments(options),
        enabled: !!options
    })
}

export const useCreateVendorCoupon = () => {
    return useMutation({
        mutationFn: vendorService.createServiceCoupon
    })
}