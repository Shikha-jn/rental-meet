import { ambassadorService } from "@/services/ambassdor/ambassdor.service"
import { useMutation, useQuery } from "@tanstack/react-query"

export const useGetAmbassadorProfile = () => {
    return useQuery({
        queryKey: ['ambassador-profile'],
        queryFn: ambassadorService.getProfile
    })
}

export const useGetAmbassadorVenues = () => {
    return useQuery({
        queryKey: ['ambassador-query'],
        queryFn: ambassadorService.getMyVenues
    })
}

export const useGetAmbassadorBookings = () => {
    return useQuery({
        queryKey: ['ambassador-bookings'],
        queryFn: ambassadorService.getAmbassadorBookings
    })
}

export const useGetAmbassadorEarnings = () => {
    return useQuery({
        queryKey: ['ambassador-earnings'],
        queryFn: ambassadorService.getEarnings
    })
}

export const useGetAmbassadorPayouts = () => {
    return useQuery({
        queryKey: ['ambassador-payouts'],
        queryFn: ambassadorService.getPayouts
    })
}

export const useRequestPayout = () => {
    return useMutation({
        mutationFn: ambassadorService.requestPayout
    })
}