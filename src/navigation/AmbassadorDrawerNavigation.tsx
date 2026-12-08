import { AmbassadorDrawerParamList } from '@/types/AmbassadorDrawerParamList';
import { createDrawerNavigator } from '@react-navigation/drawer';
import AmbassadorTabNavigation from './AmbassadorTabNavigation';
import CustomAmbassadorDrawer from '@/components/CustomAmbassadorDrawer';
import AmbassadorEarningScreen from '@/features/ambassador/screen/AmbassadorEarningScreen';
import EditAmbassadorProfileScreen from '@/features/profile/screen/EditAmbassadorProfileScreen';

const Drawer = createDrawerNavigator<AmbassadorDrawerParamList>();

const AmbassadorDrawerNavigation = () => {
    return (
        <Drawer.Navigator
            drawerContent={props => <CustomAmbassadorDrawer {...props} />}
            screenOptions={{ headerShown: false }}
        >
            <Drawer.Screen name="Home" component={AmbassadorTabNavigation} />
            <Drawer.Screen name="EarningWallet" component={AmbassadorEarningScreen} />
            <Drawer.Screen
                name="EditProfile"
                component={EditAmbassadorProfileScreen}
                options={{ drawerItemStyle: { display: 'none' } }}
            />
        </Drawer.Navigator>
    );
};

export default AmbassadorDrawerNavigation;
