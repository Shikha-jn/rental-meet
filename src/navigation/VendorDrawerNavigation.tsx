import { VendorDrawerParamList } from '@/types/VendorDrawerParamList';
import { createDrawerNavigator } from '@react-navigation/drawer';
import VendorTabNavigation from './VendorTabNavigation';
import CustomVendorDrawer from '@/components/CustomVendorDrawer';
import VendorQuotationScreen from '@/features/quotation/screen/VendorQuotationScreen';
import VendorPaymentScreen from '@/features/vendor/screen/VendorPaymentScreen';
import EditVendorProfileScreen from '@/features/profile/screen/EditVendorProfileScreen';

const Drawer = createDrawerNavigator<VendorDrawerParamList>();

const VendorDrawerNavigation = () => {
    return (
        <Drawer.Navigator
            drawerContent={props => <CustomVendorDrawer {...props} />}
            screenOptions={{ headerShown: false }}
        >
            <Drawer.Screen name="Home" component={VendorTabNavigation} />
            <Drawer.Screen name="Quotation" component={VendorQuotationScreen} />
            <Drawer.Screen name="Payments" component={VendorPaymentScreen} />
            <Drawer.Screen
                name="EditProfile"
                component={EditVendorProfileScreen}
                options={{ drawerItemStyle: { display: 'none' } }}
            />
        </Drawer.Navigator>
    );
};

export default VendorDrawerNavigation;
