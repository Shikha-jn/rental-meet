import ComingSoonScreen from '@/screens/CommingSoonScreen';
import { UserTabParamList } from '@/types/UserTabParamList';
import { NativeBottomTabScreenProps } from '@react-navigation/bottom-tabs/unstable';
import { Wrench } from 'lucide-react-native';

type ReelScreenProps = NativeBottomTabScreenProps<UserTabParamList, 'Reel'>;

const ReelScreen = ({ navigation }: ReelScreenProps) => {
    return (
        <ComingSoonScreen title="Reel screen " description="Reel view here soon." Icon={Wrench} />
    );
};

export default ReelScreen;
