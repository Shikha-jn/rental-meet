import { privateClient, publicClient } from "@/lib/apiClient";
import { ChangePasswordPayload, KycUploadPayload, LoginPayload, RegisterClientPayload, RegisterOwnerPayload, RegisterVendorPayload, SendPhoneOtpPayload, UpdateUserPayload, VerifyPhoneOtpPayload } from "./auth.type";

export const authService = {
    login: async (data: LoginPayload) => {
        const response = await publicClient.post('/auth/login', data);
        return response.data;
    },
    register: async (data: RegisterClientPayload | RegisterVendorPayload | RegisterOwnerPayload) => {
        const response = await publicClient.post('/auth/register', data);
        return response.data;
    },
    sendPhoneOtp: async (data: SendPhoneOtpPayload) => {
        const response = await publicClient.post('/auth/send-phone-otp', data);
        return response.data;
    },
    verifyPhoneOtp: async (data: VerifyPhoneOtpPayload) => {
        const response = await publicClient.post('/auth/verify-phone-otp', data);
        return response.data;
    },
    me: async () => {
        const response = await privateClient.get('/auth/me');
        return response.data;
    },
    updateProfile: async (data: UpdateUserPayload) => {
        const response = await privateClient.put('/auth/update-profile', data);
        return response.data;
    },
    changePassword: async (data: ChangePasswordPayload) => {
        const response = await privateClient.put('/auth/change-password', data);
        return response.data
    },
    deleteAccount: async () => {
        const response = await privateClient.delete('/auth/delete-account');
        return response.data
    },
    deactivateAccount: async () => {
        const response = await privateClient.put('/auth/deactivate-account');
        return response.data
    },
    uploadKyc: async (data: KycUploadPayload) => {
        const formData = new FormData();
        formData.append('idProof', data.idProof);
        formData.append('idProofType', data.idProofType);
        formData.append('addressProof', data.addressProof);
        formData.append('selfie', data.selfie);
        formData.append('idProofBack', data.idProofBack);

        const response = await privateClient.post('/auth/kyc-upload', formData, {
            headers: {
                'Content-Type': 'multipart/form-data'
            }
        });

        return response.data
    }
}