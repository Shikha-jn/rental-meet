import AppProvider from '@/providers/AppProvider';
import SplashScreen from '@/screens/splashScreen';
import TestScreen from '@/screens/TestScreen';
import { RootStackParamList } from '@/types/RootStackParamList';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

const Stack = createNativeStackNavigator<RootStackParamList>();

export default function AppNavigation() {
    return (
        <AppProvider>
            <NavigationContainer>
                <Stack.Navigator screenOptions={{ headerShown: false }}>
                    <Stack.Screen name="splash" component={SplashScreen} />
                    <Stack.Screen name="login" component={TestScreen} />
                </Stack.Navigator>
            </NavigationContainer>
        </AppProvider>
    );
}
