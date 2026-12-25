import { Injectable, NgZone } from '@angular/core';
import * as auth from 'firebase/auth';
import { AngularFireAuth } from '@angular/fire/compat/auth';
import { AngularFirestore, AngularFirestoreDocument } from '@angular/fire/compat/firestore';
import { Router } from '@angular/router';
import { BehaviorSubject, Subscription } from 'rxjs';

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  userData: any;
  userRole: string = 'BUYER';
  private firestoreSub?: Subscription;
  
  private currentUserSubject = new BehaviorSubject<any>(null);
  currentUser$ = this.currentUserSubject.asObservable();
  redirectUrl: string | null = null;

  constructor(
    public afs: AngularFirestore,
    public afAuth: AngularFireAuth,
    public router: Router,
    public ngZone: NgZone
  ) {
    // 1. Listen for global auth state changes
    this.afAuth.authState.subscribe((user) => {
      if (user) {
        this.userData = user;
        this.getUserDataFromFirestore(user.uid);
      } else {
        this.clearSession();
      }
    });

    // 2. Initialize from LocalStorage (Prev Logic: Immediate UI response)
    const savedUserData = localStorage.getItem('user');
    if (savedUserData && savedUserData !== 'null') {
      this.userData = JSON.parse(savedUserData);
      this.userRole = this.userData.role || 'BUYER';
      this.setCurrentUser(this.userData);
      this.getUserDataFromFirestore(this.userData.uid);
    }
  }

  // --- DATABASE & PHOTO SYNC ---
  getUserDataFromFirestore(uid: string) {
    if (this.firestoreSub) {
      this.firestoreSub.unsubscribe();
    }

    this.firestoreSub = this.afs.doc(`users/${uid}`).valueChanges().subscribe((data: any) => {
      if (data) {
        this.userRole = data.role || 'BUYER';
        
        const finalPhoto = (data.photoURL && data.photoURL.trim() !== '') 
                           ? data.photoURL 
                           : 'assets/default_avatar.jpg';

        const updatedUser = { 
          ...this.userData, 
          ...data,
          photoURL: finalPhoto
        };

        this.userData = updatedUser;
        localStorage.setItem('user', JSON.stringify(updatedUser));
        this.setCurrentUser(updatedUser);
      }
    });
  }

  private clearSession() {
    if (this.firestoreSub) {
      this.firestoreSub.unsubscribe();
    }
    localStorage.removeItem('user');
    this.userData = null;
    this.userRole = 'BUYER';
    this.setCurrentUser(null);
  }

  // --- CORE AUTHENTICATION METHODS ---

  async SignIn(email: string, password: string) {
    try {
      const result = await this.afAuth.signInWithEmailAndPassword(email, password);
      
      // FROM PREV: Manually set state BEFORE navigating to bypass Guard race conditions
      if (result.user) {
        this.userData = result.user;
        localStorage.setItem('user', JSON.stringify(this.userData));
        this.setCurrentUser(this.userData);
        this.getUserDataFromFirestore(result.user.uid);
        
        this.ngZone.run(() => {
          const target = this.redirectUrl || 'dashboard';
          this.router.navigate([target]);
          this.redirectUrl = null; 
        });
      }
      return result;
    } catch (error: any) {
      window.alert(error.message);
      return null; // Fixes TS7030
    }
  }

  async SignUp(email: string, password: string) {
    try {
      const result = await this.afAuth.createUserWithEmailAndPassword(email, password);
      if (result.user) {
        this.SendVerificationMail();
        await this.SetUserData(result.user);
        this.ngZone.run(() => {
          this.router.navigate(['dashboard']);
        });
      }
      return result;
    } catch (error: any) {
      window.alert(error.message);
      return null; // Fixes TS7030
    }
  }

  async SignInAsTester() {
    return this.SignIn('vivalapimp@gmail.com', 'vivalapimp');
  }

  async signInAnonymously() {
    try {
      const result = await this.afAuth.signInAnonymously();
      if (result.user) {
        // FROM PREV: Ensure storage is set before navigation
        await this.SetUserData(result.user);
        this.ngZone.run(() => {
          this.router.navigate(['dashboard']);
        });
      }
      return result;
    } catch (error: any) {
      window.alert('Could not proceed as guest.');
      return null; // Fixes TS7030
    }
  }

  async GoogleAuth() {
    return this.AuthLogin(new auth.GoogleAuthProvider());
  }

  async AuthLogin(provider: any) {
    try {
      const result = await this.afAuth.signInWithPopup(provider);
      if (result.user) {
        await this.SetUserData(result.user);
        this.ngZone.run(() => {
          this.router.navigate(['dashboard']);
        });
      }
      return result;
    } catch (error: any) {
      window.alert(error.message);
      return null;
    }
  }

  // --- DATABASE SYNCING ---
  async SetUserData(user: any, extraData?: any) {
    const userRef: AngularFirestoreDocument<any> = this.afs.doc(`users/${user.uid}`);
    const doc = await userRef.get().toPromise();
    const existingData = doc?.exists ? doc.data() : {};

    const userData: any = {
      uid: user.uid,
      email: user.email || '',
      displayName: extraData?.displayName || user.displayName || existingData.displayName || 'Maestro',
      photoURL: existingData.photoURL || user.photoURL || 'assets/default_avatar.jpg',
      role: existingData.role || 'BUYER'
    };

    // FROM PREV: Manual immediate update
    localStorage.setItem('user', JSON.stringify(userData));
    this.userData = userData;
    this.setCurrentUser(userData);
    
    return userRef.set(userData, { merge: true });
  }

  async SignOut() {
    return this.afAuth.signOut().then(() => {
      this.clearSession();
      this.router.navigate(['sign-in']);
    });
  }

  setCurrentUser(user: any): void {
    this.currentUserSubject.next(user);
  }

  // --- HELPERS ---
  isAuthenticated(): boolean {
    return this.isLoggedIn; 
  }

  get isLoggedIn(): boolean {
    const user = JSON.parse(localStorage.getItem('user') || 'null');
    return (user !== null && user.uid !== undefined);
  }

  get isFullyVerified(): boolean {
    const user = this.userData;
    if (!user) return false;
    const isGoogle = user.providerData?.some((p: any) => p.providerId === 'google.com');
    return isGoogle || user.emailVerified || user.email === 'vivalapimp@gmail.com';
  }

  async SendVerificationMail() {
    return (await this.afAuth.currentUser)?.sendEmailVerification();
  }

  async ForgotPassword(passwordResetEmail: string) {
    return this.afAuth.sendPasswordResetEmail(passwordResetEmail);
  }

  async reloadUserData(): Promise<boolean> {
    const user = await this.afAuth.currentUser;
    if (user) {
      await user.reload();
      return user.emailVerified;
    }
    return false;
  }
}