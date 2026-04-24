# Welcome to your Expo app 👋

This is an [Expo](https://expo.dev) project created with [`create-expo-app`](https://www.npmjs.com/package/create-expo-app).

## Get started

1. Install dependencies

   ```bash
   npm install
   ```

2. Start the app

   ```bash
   npx expo start
   ```

In the output, you'll find options to open the app in a

- [development build](https://docs.expo.dev/develop/development-builds/introduction/)
- [Android emulator](https://docs.expo.dev/workflow/android-studio-emulator/)
- [iOS simulator](https://docs.expo.dev/workflow/ios-simulator/)
- [Expo Go](https://expo.dev/go), a limited sandbox for trying out app development with Expo

You can start developing by editing the files inside the **app** directory. This project uses [file-based routing](https://docs.expo.dev/router/introduction).

## Get a fresh project

When you're ready, run:

```bash
npm run reset-project
```

This command will move the starter code to the **app-example** directory and create a blank **app** directory where you can start developing.

## Learn more

To learn more about developing your project with Expo, look at the following resources:

- [Expo documentation](https://docs.expo.dev/): Learn fundamentals, or go into advanced topics with our [guides](https://docs.expo.dev/guides).
- [Learn Expo tutorial](https://docs.expo.dev/tutorial/introduction/): Follow a step-by-step tutorial where you'll create a project that runs on Android, iOS, and the web.

## Join the community

Join our community of developers creating universal apps.

- [Expo on GitHub](https://github.com/expo/expo): View our open source platform and contribute.
- [Discord community](https://chat.expo.dev): Chat with Expo users and ask questions.

for upgrade eas-cli
npm install -g eas-cli

npm install -g @expo/eas-cli
eas login

eas build:configure
eas build --platform android --profile preview












































































// import { Ionicons } from '@expo/vector-icons';
// import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
// import * as React from 'react';
// import { StyleSheet, TouchableOpacity, View } from 'react-native';
// import AddTransaction from "./Components/addnew";
// import Charts from "./Components/charts";
// import Home from "./Components/home1";


// const Tab = createBottomTabNavigator();


// export default function Index() {
//   return (
//     <View style={{ flex: 1 }}>
//       <Tab.Navigator
//         screenOptions={{
//           headerShown: false,
//           tabBarShowLabel: true,
//           tabBarStyle: styles.tabBar,
//           tabBarLabelStyle: styles.label,
//         }}
//       >
//         <Tab.Screen
//           name="Home"
//           component={ Home }
//           options={{
//             tabBarIcon: ({ color }) => (
//               <Ionicons name="home-outline" size={22} color={color} />
//             ),
//           }}
//         />

//         <Tab.Screen
//           name="AddTransaction"
//           component={AddTransaction}
//           options={{
//             tabBarIcon: () => (
//               <View style={styles.fabWrapper}>
//                 <TouchableOpacity style={styles.fabButton}>
//                   <Ionicons name="add" size={32} color="#fff" />
//                 </TouchableOpacity>
//               </View>
//             ),
//             tabBarLabel: '',
//           }}
//         />

//         <Tab.Screen
//           name="Charts"
//           component={Charts}
//           options={{
//             tabBarIcon: ({ color }) => (
//               <Ionicons name="stats-chart-outline" size={22} color={color} />
//             ),
//           }}
//         />
//       </Tab.Navigator>
//     </View>
//   );
// }



// const styles = StyleSheet.create({
//   screen: {
//     flex: 1,
//     backgroundColor: '#f5f5f5',
//   },
//   tabBar: {
//     position: 'absolute',
//     height: 60,
//     marginHorizontal: 20,
//     marginBottom: 5,
//     borderRadius: 35,
//     backgroundColor: '#ffffff',
//     elevation: 10,
//   },
//   label: {
//     fontSize: 12,
//     marginBottom: 6,
//   },
//   fabWrapper: {
//     position: 'absolute',
//     top: -15,
//     alignItems: 'center',
//     width: 70,
//   },
//   fabButton: {
//     width: 50,
//     height: 50,
//     borderRadius: 30,
//     backgroundColor: '#4b4be3',
//     justifyContent: 'center',
//     alignItems: 'center',
//     elevation: 8,
//   },
// });
