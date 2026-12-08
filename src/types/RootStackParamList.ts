import { BookingDraft } from "@/features/booking/screen/BookingScreen";

export type RootStackParamList = {
    Splash: undefined;
    Welcome: undefined;
    Login: undefined;
    RoleSelect: undefined;
    Register: undefined;
    Test: undefined;
    User: undefined;
    Venue: undefined;
    Vendor: undefined;
    Ambassador: undefined;
    VenueDetail: {
        sku: string;
        id: string;
    };
    ServiceDetail: {
        slug: string;
        id: string
    };
    VendorCreateCoupon: undefined;
    Notification: undefined;
    Booking: {
        sku: string;
    };
    BookingReview: {
        draft: BookingDraft
    };
    BookingConfirmed: {
        bookingNumber: string;
        venueName: string;
        bookingDate: string;
        startTime: string;
        endTime: string;
        amount: number;
        guestCount: number;
        bookingType: string;
        confirmationHours: number | undefined;
    }
}