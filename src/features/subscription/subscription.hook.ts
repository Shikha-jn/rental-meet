import { subscriptionService } from "@/services/subscription/subscription.service"
import { useQuery } from "@tanstack/react-query"

export const useGetPlans = () => {
    return useQuery({
        queryKey: ['subscription-plans'],
        queryFn: subscriptionService.getPlans
    })
}

export const useGetSubscriptionStatus = () => {
    return useQuery({
        queryKey: ['subscription-status'],
        queryFn: subscriptionService.getSubscriptionStatus
    })
}