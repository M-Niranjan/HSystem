import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";

const firebaseConfig = {
  apiKey: "AIzaSyB2Go0D3Wq78GmCTQMlUR6HdBybrXxCRIQ",
  authDomain: "hospital07-a9f3c.firebaseapp.com",
  projectId: "hospital07-a9f3c",
  storageBucket: "hospital07-a9f3c.firebasestorage.app",
  messagingSenderId: "165479285322",
  appId: "1:165479285322:web:24525ca2d45b8f773e5cb3"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
