export interface GetBookingParams {
    page: number;
    limit: number;
    status?: string;
    search?: string;
}

export interface GetOfflineBookingParams {
    search?: string;
    venue?: string;
    bookingStatus?: 'Tentative' | 'Confirmed' | 'Completed' | 'Cancelled';
    paymentStatus?: 'Pending' | 'Partially Paid' | 'Paid';
    dateFilter?: string;
    startDate?: string;
    endDate?: string;
    page: number;
    limit: number;
}
export interface CreateBookingPayload {
    venue: string;
    customer: string;

    bookingDate: Date | string;
    startTime: string;
    endTime: string;

    bookingType: 'hourly' | 'halfday' | 'fullday' | 'perpax' | 'custom';

    amount: number;
    ownerEarnings?: number;

    // ── Selected Amenities and Services ──────────────────
    selectedAmenities: {
        basic: {
            name?: string;
            type?: string;
            rate?: number;
            rateType?: string;
            quantity?: number;
            total?: number;
        }[];

        beverages: {
            name?: string;
            ratePerUnit?: number;
            brand?: string;
            quantity?: number;
            total?: number;
        }[];

        refreshmentFood: {
            name?: string;
            ratePerPlate?: number;
            items?: string;
            quantity?: number;
            total?: number;
        }[];

        lunchThalis: {
            thaliType?: string;
            category?: string;
            ratePerPlate?: number;
            numberOfItems?: number;
            itemNames?: string;
            quantity?: number;
            total?: number;
        }[];

        additional: {
            name?: string;
            type?: string;
            charges?: number;
            quantity?: number;
            total?: number;
        }[];

        parking?: {
            cars?: number;
            twoWheelers?: number;
            charges?: number;
        };
    };

    amenitiesTotal?: number;

    // ── Price Breakdown ──────────────────────────────────
    priceBreakdown?: {
        basePrice?: number;
        amenitiesTotal?: number;
        subtotal?: number;
        durationHours?: number;
        pricingModel?: string;
        perPaxPackage?: string;
        guestCount?: number;
        parkingCharges?: number;

        // Venue GST
        venueCGST?: number;
        venueCGSTRate?: number;
        venueSGST?: number;
        venueSGSTRate?: number;
        venueHSN?: string;
        gst?: number;
        gstRate?: number;

        // Platform Fee
        platformFee?: number;
        platformFeeSource?: string;
        platformFeeType?: 'fixed' | 'percentage';
        platformFeeValue?: number;
        platformFeeRate?: number;
        platformFeePercentage?: number;
        platformFeeCGST?: number;
        platformFeeCGSTRate?: number;
        platformFeeSGST?: number;
        platformFeeSGSTRate?: number;
        platformFeeGST?: number;
        platformFeeTotal?: number;

        // Discount and Total
        discount?: number;
        discountAppliesTo?: string;
        couponCode?: string;
        total?: number;
    };

    // ── Coupon ───────────────────────────────────────────
    coupon?: {
        couponId?: string;
        code?: string;
        appliesTo?: string;
        discountAmount?: number;
        isOwnerSponsored?: boolean;
    };

    // ── Venue Invoice ────────────────────────────────────
    venueInvoice?: {
        invoiceNumber?: string;
        amount?: number;
        cgst?: number;
        cgstRate?: number;
        sgst?: number;
        sgstRate?: number;
        total?: number;
        hsnCode?: string;
    };

    // ── Platform Invoice ─────────────────────────────────
    platformInvoice?: {
        invoiceNumber?: string;
        platformFee?: number;
        platformFeeRate?: number;
        cgst?: number;
        cgstRate?: number;
        sgst?: number;
        sgstRate?: number;
        total?: number;
        hsnCode?: string;
    };

    // ── GST Settings Snapshot ────────────────────────────
    gstSettingsSnapshot?: {
        venueCGST?: number;
        venueSGST?: number;
        venueHSN?: string;
        platformFeeType?: string;
        platformFeeValue?: number;
        platformFeePercentage?: number;
        platformCGST?: number;
        platformSGST?: number;
    };

    // ── Customer Details ─────────────────────────────────
    customerDetails?: {
        name?: string;
        email?: string;
        phone?: string;
        eventType?: string;
        guestCount?: number;
        specialRequirements?: string;
        gstNumber?: string;
        companyName?: string;
    };

    // ── Booking Status ───────────────────────────────────
    status?: 'pending' | 'confirmed' | 'cancelled' | 'completed';

    paymentStatus?: 'pending' | 'paid' | 'refunded';
    paymentId?: string;

    paymentDetails?: {
        razorpay_order_id?: string;
        razorpay_payment_id?: string;
        razorpay_signature?: string;
        paidAt?: Date | string;
    };


}

export interface ModifyBookingPayload {
    bookingDate: Date | string;
    startTime: string;
    endTime: string;

    bookingType: 'hourly' | 'halfday' | 'fullday' | 'perpax' | 'custom';

    amount: number;

    selectedAmenities: CreateBookingPayload['selectedAmenities'];

    amenitiesTotal?: number;

    priceBreakdown?: CreateBookingPayload['priceBreakdown'];

    customerDetails?: CreateBookingPayload['customerDetails'];
}

export interface CreateServiceBookingPayload {
    service: string;
    vendor: string;
    customer?: string;

    quotationNumber?: string;
    bookingNumber?: string;

    eventDate: Date;

    customerInfo?: {
        name?: string;
        email?: string;
        phone?: string;
        company?: string;
        eventName?: string;
        notes?: string;
    };

    serviceSnapshot?: {
        title?: string;
        category?: string;
        companyName?: string;
        city?: string;
        state?: string;
    };

    items: {
        name?: string;
        price?: number;
        unit?: string;
        quantity?: number;
        amount?: number;
    }[];

    pricing?: {
        subtotal?: number;
        serviceCGST?: number;
        serviceSGST?: number;
        cgstPct?: number;
        sgstPct?: number;
        platformFee?: number;
        platformFeePct?: number;
        platformFeeGST?: number;
        total?: number;
    };

    status?: 'enquiry' | 'confirmed' | 'cancelled';

    paymentStatus?: 'pending' | 'paid' | 'failed';

    paymentDetails?: {
        razorpay_order_id?: string;
        razorpay_payment_id?: string;
        razorpay_signature?: string;
        paidAt?: Date;
    };

    amount?: number;

    coupon?: {
        couponId?: string;
        code?: string;
        discountAmount?: number;
    };

    downloadedAt?: Date;
    serviceId?: string;
}