import { ambassadorService } from "@/services/ambassdor/ambassdor.service"
import { authService } from "@/services/auth/auth.service"
import { useMutation } from "@tanstack/react-query"

export const useLogin = () => {
    return useMutation({
        mutationFn: authService.login
    })
}

export const useRegister = () => {
    return useMutation({
        mutationFn: authService.register
    })
}

export const useSendPhoneOtp = () => {
    return useMutation({
        mutationFn: authService.sendPhoneOtp
    })
}

export const useVerifyPhoneOtp = () => {
    return useMutation({
        mutationFn: authService.verifyPhoneOtp
    })
}

export const useAmbassadorRegister = () => {
    return useMutation({
        mutationFn: ambassadorService.register
    })
}