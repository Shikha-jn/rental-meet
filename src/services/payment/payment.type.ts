export interface CreatePaymentPayload {
    amount: number;
    bookingType: string;
}

export interface VerifyPaymentPayload {
    razorpay_order_id: string;
    razorpay_payment_id: string;
    razorpay_signature: string;
    bookingId: string;
    paidAmount: number;
    bookingType: string;
}