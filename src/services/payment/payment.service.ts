import { privateClient } from "@/lib/apiClient"
import { CreatePaymentPayload, VerifyPaymentPayload } from "./payment.type"

export const paymentService = {
    createOrder: async (data: CreatePaymentPayload) => {
        const response = await privateClient.post('/payment/create-order', data);
        return response.data;
    },
    verifyPayment: async (data: VerifyPaymentPayload) => {
        const response = await privateClient.post('/payment/verify', data);
        return response;
    }
}