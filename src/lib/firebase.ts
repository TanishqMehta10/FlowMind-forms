import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, RecaptchaVerifier, signInWithPhoneNumber } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: "AIzaSyCoFOq2k4XwEXLWQ35NRhx6A81z63PXf7I",
  authDomain: "flowmindforms-fd41c.firebaseapp.com",
  projectId: "flowmindforms-fd41c",
  storageBucket: "flowmindforms-fd41c.firebasestorage.app",
  messagingSenderId: "691595843676",
  appId: "1:691595843676:web:2901817faa0ecb235aee99",
  measurementId: "G-6YXR65E2V1"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
export const googleProvider = new GoogleAuthProvider();

export { RecaptchaVerifier, signInWithPhoneNumber };
