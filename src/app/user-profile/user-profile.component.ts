import { Component, OnInit } from '@angular/core';
import { AuthService } from '../services/auth.service';
import { AngularFirestore } from '@angular/fire/compat/firestore';
import { HttpClient } from '@angular/common/http';
import imageCompression from 'browser-image-compression';

@Component({
  selector: 'app-user-profile',
  templateUrl: './user-profile.component.html',
  styleUrls: ['./user-profile.component.scss']
})
export class UserProfileComponent implements OnInit {
  // Form properties
  updatedDisplayName: string = '';
  updatedBio: string = '';
  
  // State tracking
  isSaving: boolean = false;

  constructor(
    public authService: AuthService,
    private firestore: AngularFirestore,
    private http: HttpClient
  ) {}

  ngOnInit(): void {
    // Sync local variables with current auth data on load
    if (this.authService.userData) {
      this.updatedDisplayName = this.authService.userData.displayName || '';
      this.updatedBio = this.authService.userData.bio || '';
    }
  }

  /**
   * Updates text-based profile information in Firestore
   */
  async updateProfile() {
    if (!this.authService.userData?.uid) return;
    
    this.isSaving = true;
    try {
      const uid = this.authService.userData.uid;
      
      // 1. Update the document in Firestore
      await this.firestore.doc(`users/${uid}`).update({
        displayName: this.updatedDisplayName,
        bio: this.updatedBio
      });
      
      // 2. Update local state so changes reflect immediately in the UI
      const updatedUser = { 
        ...this.authService.userData, 
        displayName: this.updatedDisplayName, 
        bio: this.updatedBio 
      };
      
      this.authService.userData = updatedUser;
      localStorage.setItem('user', JSON.stringify(updatedUser));
      this.authService.setCurrentUser(updatedUser);
      
      alert('Studio Identity synced successfully.');
    } catch (error) {
      console.error('Update failed:', error);
      alert('Error syncing profile text.');
    } finally {
      this.isSaving = false;
    }
  }

  /**
   * Handles image selection, compression, and Hostinger upload
   */
  async uploadProfilePicture(event: any) {
    const file = event.target.files[0];
    if (!file || !this.authService.userData?.uid) return;

    this.isSaving = true;

    try {
      // 1. Compression Options
      const options = {
        maxSizeMB: 0.5,          // Aim for 500KB
        maxWidthOrHeight: 1000, // Max dimension 1000px
        useWebWorker: true
      };

      // 2. Compress the file before sending
      const compressedFile = await imageCompression(file, options);

      // 3. Prepare form data for Hostinger PHP script
      const formData = new FormData();
      formData.append('avatar', compressedFile, compressedFile.name);
      formData.append('userId', this.authService.userData.uid);

      // 4. POST to Hostinger API
      this.http.post('https://mr3anderson.pro/api/upload_avatar.php', formData)
        .subscribe({
          next: (res: any) => {
            if (res.url) {
              // 5. Save the new Hostinger URL to Firebase Firestore
              this.firestore.doc(`users/${this.authService.userData.uid}`).update({
                photoURL: res.url
              });

              // 6. Update local memory so Sidebar and Profile update instantly
              const updatedUser = { ...this.authService.userData, photoURL: res.url };
              this.authService.userData = updatedUser;
              localStorage.setItem('user', JSON.stringify(updatedUser));
              this.authService.setCurrentUser(updatedUser);

              alert('Profile picture optimized and synced.');
            }
          },
          error: (err) => {
            console.error('Upload failed', err);
            alert('Upload failed. Check CORS or Folder permissions.');
            this.isSaving = false;
          },
          complete: () => this.isSaving = false
        });

    } catch (error) {
      console.error('Compression Error:', error);
      this.isSaving = false;
    }
  }

  /**
   * Fallback for broken images
   */
  handleImageError(event: Event) {
    const imgElement = event.target as HTMLImageElement;
    if (imgElement) {
      // Set to local default
      imgElement.src = 'https://mr3anderson.pro/api/uploads/avatars/default_avatar.jpg';
      // Prevent infinite loops if the default is also missing
      imgElement.onerror = null; 
    }
  }

  /**
   * Account deactivation with safety checks
   */
  async deactivateAccount() {
    const firstConfirm = window.confirm("Are you sure? This will hide your Studio Identity from the RESON community.");
    
    if (firstConfirm) {
      const finalCheck = prompt("To confirm, please type 'DEACTIVATE' in the box below:");
      
      if (finalCheck === 'DEACTIVATE') {
        try {
          const uid = this.authService.userData.uid;
          await this.firestore.doc(`users/${uid}`).update({
            status: 'inactive',
            deactivatedAt: new Date()
          });
          
          alert("Account deactivated. Signing out...");
          this.authService.SignOut();
        } catch (error) {
          console.error("Deactivation failed", error);
        }
      } else {
        alert("Verification failed. Deactivation cancelled.");
      }
    }
  }
}
