import { ambassadorService } from "@/services/ambassdor/ambassdor.service"
import { authService } from "@/services/auth/auth.service"
import { vendorService } from "@/services/vendor/vendor.service"
import { useMutation, useQuery } from "@tanstack/react-query"

export const useGetMe = () => {
    return useQuery({
        queryKey: ['me'],
        queryFn: authService.me
    })
}

export const useUpdateUser = () => {
    return useMutation({
        mutationFn: authService.updateProfile
    })
}

export const useChangePassword = () => {
    return useMutation({
        mutationFn: authService.changePassword
    })
}

export const useDeleteUser = () => {
    return useMutation({
        mutationFn: authService.deactivateAccount
    })
}

export const useDeactivateUser = () => {
    return useMutation({
        mutationFn: authService.deactivateAccount
    })
}

export const useUploadKyc = () => {
    return useMutation({
        mutationFn: authService.uploadKyc
    })
}

export const useUpdateVendorProfile = () => {
    return useMutation({
        mutationFn: vendorService.updateVendorProfile
    })
}

export const useUpdateAmbassadorProfile = () => {
    return useMutation({
        mutationFn: ambassadorService.updateProfile
    })
}