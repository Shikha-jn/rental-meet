import { DrawerParamList } from '@/types/DrawerParamList';
import { createDrawerNavigator } from '@react-navigation/drawer';
import CustomDrawer from '@/components/CustomDrawer';
import UserTabNavigation from './UserTabNavigation';
import EditProfileScreen from '@/features/profile/screen/EditProfileScreen';
import MyServiceBookingScreen from '@/features/booking/screen/MyServiceBookingScreen';
import MyEnquiryScreen from '@/features/booking/screen/MyEnquiryScreen';

const Drawer = createDrawerNavigator<DrawerParamList>();

const DrawerNavigation = () => {
    return (
        <Drawer.Navigator
            drawerContent={props => <CustomDrawer {...props} />}
            screenOptions={{
                headerShown: false,
                drawerType: 'front',
                overlayColor: 'rgba(32,30,30,0.45)',
                drawerStyle: { width: '90%' },
            }}
        >
            <Drawer.Screen name="Home" component={UserTabNavigation} />
            <Drawer.Screen
                name="EditProfile"
                component={EditProfileScreen}
                options={{ drawerItemStyle: { display: 'none' } }}
            />
            <Drawer.Screen name="ServiceBooking" component={MyServiceBookingScreen} />
            <Drawer.Screen name="MyEnquiry" component={MyEnquiryScreen} />
        </Drawer.Navigator>
    );
};

export default DrawerNavigation;
