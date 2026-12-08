import { vendorService } from "@/services/vendor/vendor.service"
import { useQuery } from "@tanstack/react-query"

export const useGetServiceQuotationDownloads = () => {
    return useQuery({
        queryKey: ['service-quotation-downloads'],
        queryFn: vendorService.getServiceQuotationDownloads
    })
}