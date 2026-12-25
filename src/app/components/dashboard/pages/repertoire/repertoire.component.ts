import { Component, OnInit } from '@angular/core';
import { AngularFireStorage } from '@angular/fire/compat/storage'; // Using Firebase Compat

@Component({
  selector: 'app-repertoire',
  templateUrl: './repertoire.component.html',
  styleUrls: ['./repertoire.component.scss']
})
export class RepertoireComponent implements OnInit {
  // Mocking purchased digital goods (Replace with Firestore query later)
  digitalLibrary = [
    { 
      id: 'prod_digi_007', 
      name: 'Neo-Classical Piano MIDI', 
      type: 'MIDI / Digital', 
      imageUrl: 'https://mr3anderson.pro/images/neoclassical-midi.jpg',
      description: 'Complex, emotionally gravitating MIDI piano arrangements.',
      fileUrl: 'products/midi/neoclassical_007.zip' // Actual Firebase Storage path
    },
    // ... other items
  ];

  // Object to track loading state for individual buttons
  isDownloading: { [key: string]: boolean } = {}; 

  constructor(private storage: AngularFireStorage) { }

  ngOnInit(): void {}

  downloadItem(fileUrl: string, itemId: string, itemName: string): void {
    // 1. Set the specific item's button to a loading state
    this.isDownloading[itemId] = true;

    // 2. Get the reference to the file in Firebase Storage
    const ref = this.storage.ref(fileUrl);

    // 3. Get the secure download URL
    ref.getDownloadURL().subscribe({
      next: (url) => {
        // 4. Fetch the file as a Blob to force a real download (bypasses browser media players)
        fetch(url)
          .then(res => res.blob())
          .then(blob => {
            const blobUrl = window.URL.createObjectURL(blob);
            const anchor = document.createElement('a');
            anchor.href = blobUrl;
            
            // Format a clean filename, e.g., "Neo-Classical Piano MIDI.zip"
            const extension = fileUrl.split('.').pop(); 
            anchor.download = `${itemName.replace(/\s+/g, '_')}.${extension}`;
            
            document.body.appendChild(anchor);
            anchor.click();
            document.body.removeChild(anchor);
            window.URL.revokeObjectURL(blobUrl);
            
            this.isDownloading[itemId] = false; // Reset button
          })
          .catch(err => {
            console.error('Blob fetch failed:', err);
            this.isDownloading[itemId] = false;
          });
      },
      error: (err) => {
        console.error('Firebase Storage URL fetch failed:', err);
        this.isDownloading[itemId] = false;
      }
    });
  }
}