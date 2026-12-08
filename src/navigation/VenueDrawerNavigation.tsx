import { VenueDrawerParamList } from '@/types/VenueDrawerParamList';
import { createDrawerNavigator } from '@react-navigation/drawer';
import VenueTabNavigation from './VenueTabNavigation';
import CustomVenueDrawer from '@/components/CustomVenueDrawer';
import MyVenueScreen from '@/features/venue/screen/MyVenueScreen';
import SubscriptionScreen from '@/features/subscription/SubscriptionScreen';
import VenueEnquiryScreen from '@/features/venue/screen/VenueEnquiryScreen';
import VenuePaymentsScreen from '@/features/venue/screen/VenuePaymentsScreen';
import VenueQuotationScreen from '@/features/venue/screen/VenueQuotationScreen';
import VenueCouponScreen from '@/features/venue/screen/VenueCouponScreen';
import EditProfileScreen from '@/features/profile/screen/EditProfileScreen';
import AddVenueScreen from '@/features/venue/screen/AddVenueScreen';

const Drawer = createDrawerNavigator<VenueDrawerParamList>();

const VenueDrawerNavigation = () => {
    return (
        <Drawer.Navigator
            drawerContent={props => <CustomVenueDrawer {...props} />}
            screenOptions={{ headerShown: false }}
        >
            <Drawer.Screen name="Home" component={VenueTabNavigation} />
            <Drawer.Screen name="MyVenue" component={MyVenueScreen} />
            <Drawer.Screen name="SubscriptionPlan" component={SubscriptionScreen} />
            <Drawer.Screen name="Enquiries" component={VenueEnquiryScreen} />
            <Drawer.Screen name="Payment" component={VenuePaymentsScreen} />
            <Drawer.Screen name="Quotations" component={VenueQuotationScreen} />
            <Drawer.Screen name="Coupons" component={VenueCouponScreen} />
            <Drawer.Screen name="AddVenue" component={AddVenueScreen} />
            <Drawer.Screen
                name="EditProfile"
                component={EditProfileScreen}
                options={{ drawerItemStyle: { display: 'none' } }}
            />
        </Drawer.Navigator>
    );
};

export default VenueDrawerNavigation;
