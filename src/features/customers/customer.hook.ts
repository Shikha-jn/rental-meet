import { venueService } from "@/services/venue/venue.service"
import { useQuery } from "@tanstack/react-query"

export const useGetVenueCustomers = () => {
    return useQuery({
        queryKey: ['venue-customer'],
        queryFn: venueService.getVenueCustomers
    })
}