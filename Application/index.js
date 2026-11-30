import 'react-native-gesture-handler';
import { enableScreens, enableFreeze } from 'react-native-screens';
import { registerRootComponent } from 'expo';

import App from './App';

enableScreens(true);
enableFreeze(true);

registerRootComponent(App);
