import { venueService } from "@/services/venue/venue.service"
import { useQuery } from "@tanstack/react-query"

export const useGetVenueMediaProfileState = () => {
    return useQuery({
        queryKey: ['venue-media-profile'],
        queryFn: venueService.getMediaProfileStats
    })
}