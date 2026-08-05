import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, RecaptchaVerifier, signInWithPhoneNumber } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: "AIzaSyBxga85gxBHw41gjJWU50okAuhuG0i66SU",
  authDomain: "flowmindai-91fdb.firebaseapp.com",
  projectId: "flowmindai-91fdb",
  storageBucket: "flowmindai-91fdb.firebasestorage.app",
  messagingSenderId: "322915503234",
  appId: "1:322915503234:web:1544aaf14f50300523f89b",
  measurementId: "G-PP9DGE9CJF"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
export const googleProvider = new GoogleAuthProvider();

export { RecaptchaVerifier, signInWithPhoneNumber };
