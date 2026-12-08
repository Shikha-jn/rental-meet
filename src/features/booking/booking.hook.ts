import { bookingService } from "@/services/booking/booking.service";
import { GetBookingParams, GetOfflineBookingParams } from "@/services/booking/booking.type";
import { useMutation, useQuery } from "@tanstack/react-query";

export const useGetMyBookings = (options: GetBookingParams) => {
    return useQuery({
        queryKey: ['my-booking', options],
        queryFn: () => bookingService.getMyBookings(options),
        enabled: !!options
    })
}

export const useGetMyEnquiries = () => {
    return useQuery({
        queryKey: ['my-enquiry'],
        queryFn: bookingService.getMyEnquires
    })
}

export const useGetMyServiceBookings = () => {
    return useQuery({
        queryKey: ['my-service-bookings'],
        queryFn: bookingService.getMyServiceBookings
    })
}

export const useGetBookingDetails = (id: string) => {
    return useQuery({
        queryKey: ['booking-detail', id],
        queryFn: () => bookingService.getBookingDetail(id),
        enabled: !!id
    })
}

export const useGetOfflineBooking = (options: GetOfflineBookingParams) => {
    return useQuery({
        queryKey: ['offline-booking', options],
        queryFn: () => bookingService.getOfflineBookings(options),
        enabled: !!options
    })
}

export const useGetOfflineBookingStats = () => {
    return useQuery({
        queryKey: ['offline-bookings'],
        queryFn: bookingService.getOfflineBookingStats
    })
}

export const useCreateVenueBooking = () => {
    return useMutation({
        mutationFn: bookingService.createBooking
    })
}