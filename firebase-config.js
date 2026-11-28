// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getAnalytics } from "firebase/analytics";
// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: "AIzaSyBpyHtOr-o9RpVNKVBgNIBJESSlVtFG_zg",
  authDomain: "yooin-fastfood.firebaseapp.com",
  projectId: "yooin-fastfood",
  storageBucket: "yooin-fastfood.firebasestorage.app",
  messagingSenderId: "852280163584",
  appId: "1:852280163584:web:1f6140b17c0d3f020dc7e5",
  measurementId: "G-P5984DBBQ0"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const analytics = getAnalytics(app);