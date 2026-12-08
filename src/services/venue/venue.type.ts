export interface getVenueParamList {
    city?: string;
    location?: string;
    venueType?: string;
    capacity?: string;
    status?: string;
    minPrice?: number;
    maxPrice?: number;
    search?: string;
    page: number;
    limit: number;
}

export interface getMediaPostParams {
    tab: 'posts' | 'video' | 'photo' | 'saved';
    page: number;
    limit: number;
}

export interface GetOwnerPaymentsParams {
    status?: string;
    venueId?: string;
    page: number;
    limit: number;
}

export type PricingModel = 'onlyRent' | 'rentWithAmenities' | 'perPax';

export interface RentPricing {
    hourly: RentRate;
    halfDay: RentRate;
    fullDay: RentRate;
}

export interface RentRate {
    rate: number;
    extraPerHour: number;
}

export interface PerPaxPricing {
    withoutFood: PaxRate;
    breakfastOnly: PaxRate;
    breakfastLunch: PaxRate;
    lunchOnly: PaxRate;
    dinnerOnly: PaxRate;
    allMeals: PaxRate;
}

export interface PaxRate {
    rate: number;
    minPax: number;
}

export interface AmbassadorAddVenuePayload {
    businessName: string;
    description: string;
    venueType: string[];
    foodType: 'Veg' | 'Non Veg' | 'Both';
    capacity: string;
    areaSqft: number;
    termsAccepted: boolean;
    listingSource: string;
    onboardingPhase: number;
    isProvisional: boolean;

    ownerInfo: {
        fullName: string;
        mobile: string;
        email: string;
        authorisedPerson: {
            name: string;
            fullName: string;
            phone: string;
            mobile: string;
            email: string;
        };
    };
    location: {
        address: string;
        landmark: string;
        state: string;
        city: string;
        area: string;
        pincode: string;
        googleMapLink: string;
        parkingAvailability: 'Free' | 'Paid' | 'Limited' | 'None';
        parkingDetails: {
            type: 'Free' | 'Paid' | 'Limited' | 'None';
            carsCapacity: number;
            twoWheelerCapacity: number;
            carCharges: number;
            twoWheelerCharges: number;
        };
    };
    pricing: {
        selectedPricingModels: PricingModel[];
        onlyRent: RentPricing;
        rentWithAmenities: RentPricing;
        perPax: PerPaxPricing;
    };
    images: {
        url: string;
        category: string;
        isFeatured: boolean;
    }[];
}

type capacity = 'Up to 10' | '10-25' | '25–50' | '25-50' | '50–100' | '50-100' | '100–150' | '100-150' | '150–200' | '150-200' | '200-300' | '300-400' | '400-500' | '500-700' | '700-1000' | '1000-1500' | '1500-2000' | '2000+';

export interface CreateVenuePayload {
    owner: string;

    //STEP 1: Basic Information
    businessName: string;
    venueType: string[];
    venueTypeIds: string[];
    foodType: 'Veg' | 'Non Veg' | 'Non-Veg' | 'Both';
    description: string;
    capacity: capacity;
    areaSqft: number;
    yearEstablished: string;
    floor: string;
    seatingArrangements: string[];

    //STEP 2: Address Location
    location: {
        address: string;
        landmark: string;
        state: string;
        city: string;
        village: string;
        area: string;
        pincode: string;
        googleMapLink: string;
        parkingDetails: {
            type: 'Free' | 'Paid' | 'Limited' | 'None';
            carsCapacity: number;
            twoWheelerCapacity: number;
            carCharges: number;
            twoWheelerCharges: number;
        };
        nearestBusAuto: string;
        nearestMetroTrain: string;
    };

    //STEP 3: Amenities
    amenities: {
        basic: {
            name: string;
            available: boolean;
            type: 'Included' | 'Paid';
            rate: number;
            rateType: 'Fixed' | 'Per Use';
            maxQuantity: number;
        }[];
        beverages: {
            name: string;
            available: boolean;
            ratePerUnit: number;
            brand: string;
        }[];
        refreshmentFood: {
            name: string;
            available: boolean;
            ratePerPlate: number;
            items: string;
        }[];
        lunchThalis: {
            thaliType: string;
            available: boolean;
            categories: {
                category: string;
                ratePerPlate: number;
                numberOfItems: number;
                itemNames: string;
            }[];
        }[];
        kitchenAccess: {
            available: boolean;
            type: 'Included' | 'Paid';
            charges: number;
        };
        diningArea: {
            available: boolean;
            type: 'Included' | 'Paid';
            charges: number;
        };
        additional: {
            name: string;
            available: boolean;
            type: 'Included' | 'Paid';
            charges: number;
        };
    };

    //STEP 4: Catering Facility
    cateringFacility: {
        available: boolean;
        outsideCateringAllowed: boolean;
        beverages: {
            name: string;
            available: boolean;
            ratePerUnit: number;
        }[];
        breakfast: {
            name: string;
            available: boolean;
            ratePerPlate: number;
            items: string;
        }[];
        lunchDinner: {
            name: string;
            available: boolean;
            foodType: 'Veg' | 'Non-Veg' | 'Both';
            ratePerPlate: number;
            items: string;
        }[];
    };

    //STEP 5: Additional Facilities    
    servicesAvailable: string[];
    additionalFacilities: {
        name: string;
        available: boolean;
        type: 'Included' | 'Paid';
        charges: number;
        description: string;
    };

    //STEP 6: Pricing & Taxes
    pricing: {
        enabledOptions: {
            perHour: boolean;
            halfDay: boolean;
            fullDay: boolean;
        };
        perHour: {
            weekday: number;
            weekend: number;
        };
        halfDay: {
            weekday: number;
            weekend: number;
        };
        fullDay: {
            weekday: number;
            weekend: number;
        };
        extraHourRate: {
            weekday: number;
            weekend: number;
        };
        selectedPricingModels: string[];
        onlyRent: {
            hourly: {
                rate: number;
                extraPerHour: number;
            };
            halfDay: {
                rate: number;
                extraPerHour: number;
            };
            fullDay: {
                rate: number;
                extraPerHour: number;
            };
        };
        rentWithAmenities: {
            hourly: {
                rate: number;
                extraPerHour: number;
            };
            halfDay: {
                rate: number;
                extraPerHour: number;
            };
            fullDay: {
                rate: number;
                extraPerHour: number;
            };
        };
        perPax: {
            withoutFood: {
                rate: number;
                minPax: number
            };
            breakfastOnly: {
                rate: number;
                minPax: number
            };
            breakfastLunch: {
                rate: number;
                minPax: number
            };
            lunchOnly: {
                rate: number;
                minPax: number
            };
            dinnerOnly: {
                rate: number;
                minPax: number
            };
            allMeals: {
                rate: number;
                minPax: number
            };
        };
        customPricing: {
            name: string;
            hourly: {
                rate: number;
                extraPerHour: number;
            };
            halfDay: {
                rate: number;
                extraPerHour: number;
            };
            fullDay: {
                rate: number;
                extraPerHour: number;
            };
            packages: {
                name: string;
                hourlyRate: number;
                halfDayRate: number;
                fullDayRate: number;
            }[];
        };
    };
    availability: {
        openingTime: string;
        closingTime: string;
        onlineBookingSchedule: {
            enabled: boolean;
            openingTime: string;
            closingTime: string;
        };
        availableDays: 'Monday' | 'Tuesday' | 'Wednesday' | 'Thursday' | 'Friday' | 'Saturday' | 'Sunday';
        advanceBookingRule: string;
        confirmationHours: number;
    };
    taxSettings: {
        taxType: 'GST Included' | 'GST Extra' | 'GST Not Applicable';
        gstRate: number;
    };

    //STEP 7: Photos
    images: {
        url: string;
        category: 'Featured' | 'Exterior' | 'Interior' | 'Amenities' | 'Additional' | 'Front / Entrance' | 'Front/Entrance' | 'Main Hall / Space' | 'Main Hall' | 'Seating Area' | 'Parking' | 'Facilities' | 'Outdoor Area' | 'Other';
        isFeatured: boolean;
        uploadedAt: string;
    }[];

    //STEP 8: Social Pages
    socialLinks: {
        instagram: string;
        facebook: string;
        youtube: string;
        website: string;
    };

    //STEP 9: Documents
    ownerInfo: {
        fullName: string;
        email: string;
        mobile: string;
        alternatePhone: string;
        role: string;
        hasGST: boolean;
        gstNumber: string;
        gstCertificateUrl: string;
        gstCertificatePublicId: string;
    };
    documents: {
        idProof: {
            type: string;
            number: string;
            frontUrl: string;
            backUrl: string;
            aadhaarNumber: string;
            aadhaarFrontUrl: string;
            aadhaarBackUrl: string;
            aadhaarFrontPublicId: string;
            aadhaarBackPublicId: string;
            panNumber: string;
            panUrl: string;
            panPublicId: string;
            gstDocUrl: string;
            gstDocPublicId: string;
        };
        selfieUrl: string;
        selfiePublicId: string;
        businessProof: {
            type: string;
            documentUrl: string;
            publicId: string;
            otherSpecify: string;
        };
        propertyProof: {
            type: string;
            documentUrl: string;
            publicId: string;
            otherSpecify: string;
        };
        applicableCertificates: {
            type: string;
            documentUrl: string;
            publicId: string;
            otherSpecify: string;
        };
        fireNOC: {
            url: string;
            publicid: string;
        },
        fssai: {
            url: string;
            publicId: string;
        },
        verified: boolean;
    };
    bankDetails: {
        accountHolderName: string;
        accountNumber: string;
        ifscCode: string;
        bankName: string;
        branchName: string;
        accountType: 'Savings' | 'Current';
        bankProofUrl: string;
        bankProofPublicId: string;
        razorpayAccountId: string;
        linkedAccountId: string;
        razorpayAccountStatus: string;
        razorpayAccountCreatedAt: string;
        razorpayAccountSyncedAt: string;
    };

    //STEP 10: Rules & Terms
    rulesAndPolicies: {
        foodPolicy: string;
        outsideVendors: string;
        decoration: string;
        musicNoise: string;
        alcohol: string;
        pets: string;
    };
    cancellationPolicy: {
        policyType: string;
        customNoticeDays: string;
        customRefundPercent: string;
        moreThanDays: string;
        moreThanDaysRefund: string;
        withinDays: string;
        withinDaysRefund: string;
        withinHours: string;
        withinHoursRefund: string;
        noShowRefund: string;
    };
    termsAccepted: boolean;
    termsAcceptedDate: string;
}