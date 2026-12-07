import { Platform } from 'react-native';

/**
 * Whether membership and Boost can be bought inside the app.
 *
 * Google Play requires Play Billing for digital features sold in an Android
 * app, and forbids pointing people to pay elsewhere. Until Play Billing is
 * added, the Android app shows membership status and receipts only: no
 * prices, no pay buttons, no links out.
 */
export const canBuyInApp = Platform.OS !== 'android';
