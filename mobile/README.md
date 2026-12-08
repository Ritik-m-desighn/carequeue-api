# CareQueue mobile app

The Expo app is a native mobile client for the same CareQueue API and Socket.IO server used by `../frontend`. It has separate customer, doctor, and admin screens built with React Native controls.

## Run it on a phone with Expo Go

1. Install dependencies once from this folder with `npm install`.
2. Copy `.env.example` to `.env`. The example points to the hosted Render API. For local backend development, set `EXPO_PUBLIC_API_BASE_URL` to `http://<computer-lan-ip>:5000/api` and `EXPO_PUBLIC_SOCKET_URL` to `http://<computer-lan-ip>:5000`. Use your computer's current IPv4 address on Wi-Fi; do not use `localhost` for a physical phone.
3. To use the hosted API, leave the Render URLs in `.env`. For local backend development, start the backend from `../backend` with `npm run dev` and use your computer's LAN address.
4. From this folder, run `npm start` and scan the QR code with Expo Go. Keep the phone and computer on the same Wi-Fi. On iPhone, allow Expo Go to access the local network.

If the QR connection is blocked by the Wi-Fi network, run `npm run start:tunnel` instead. SDK 58 tunnels need the same Expo account signed in on the computer and Expo Go. A tunnel only connects Expo Go to Metro; the phone still needs a network route to the backend URL in `.env`.

The Expo public environment variables are included in the client bundle. Put only server URLs there, never credentials or secrets. Restart Expo after changing `.env`.

## Live updates and notifications

While the app is open and connected, appointment changes refresh automatically and new notifications appear as an in-app banner. The Expo Go setup does not include operating-system push notifications while the app is in the background or closed; that requires push notification setup and a development build.

## Useful checks

- `npm run format` formats the mobile app source.
- `npm run lint` checks the mobile app source.
- `npx expo install --check` checks Expo package versions.
- `npx expo export --platform android` checks that the Android JavaScript bundle can be built.
