export {initializeApp,deleteApp} from 'https://www.gstatic.com/firebasejs/12.15.0/firebase-app.js';
export {getAuth,onAuthStateChanged,signInWithEmailAndPassword,signOut,sendPasswordResetEmail,createUserWithEmailAndPassword,
  setPersistence,inMemoryPersistence,deleteUser,updatePassword,EmailAuthProvider,reauthenticateWithCredential,
  RecaptchaVerifier,signInWithPhoneNumber,PhoneAuthProvider,linkWithCredential,updatePhoneNumber,getAdditionalUserInfo} from 'https://www.gstatic.com/firebasejs/12.15.0/firebase-auth.js';
export {initializeFirestore,persistentLocalCache,persistentMultipleTabManager,getDocFromCache,getDocFromServer,onSnapshot,doc,getDoc,setDoc,updateDoc,addDoc,getDocs,collection,query,where,orderBy,serverTimestamp,Timestamp} from 'https://www.gstatic.com/firebasejs/12.15.0/firebase-firestore.js';
