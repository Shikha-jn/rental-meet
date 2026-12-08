export interface getVendorParamList {
    category?: string;
    city?: string;
    search?: string;
    limit: number;
    page: number;
    maxPrice?: string;
}

export interface getVendorPaymentsParams {
    status?: string;
    startDate?: string;
    endData?: string;
    page: number;
    limit: number;
}

export interface CreateCouponPayload {
    code: string;
    discountType: 'fixed' | 'percentage';
    discountValue: number;
    expiryDate: string;
    maxDiscount?: number;
    maxUses: number;
    minBookingAmount: number;
    serviceId: string;
}

export interface UpateVendorProfilePayload {
    businessInfo: {
        companyName: string;
        hasGST: boolean;
        gstNumber: string;
        legalName: string;
        panNumber: string;
        category: string;
    };
    basicInfo: {
        fullName: string;
        phone: string;
        altPhone: string;
    }
    ;
    address: {
        street: string;
        city: string;
        state: string;
        pincode: string;
    }
    ;
    bankDetails: {
        accountHolderName: string;
        accountNumber: string;
        ifscCode: string;
        bankName: string;
    };
}