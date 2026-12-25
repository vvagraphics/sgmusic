import { Component, OnInit, AfterViewInit, ViewChild, ElementRef } from '@angular/core';
import { AngularFirestore } from '@angular/fire/compat/firestore';
import { AngularFireStorage } from '@angular/fire/compat/storage';
import { AuthService } from '../../../../services/auth.service';
import { finalize } from 'rxjs/operators';
import Chart from 'chart.js/auto';

@Component({
  selector: 'app-store-manager',
  templateUrl: './store-manager.component.html',
  styleUrls: ['./store-manager.component.scss']
})
export class StoreManagerComponent implements OnInit, AfterViewInit {
  @ViewChild('salesChart') private chartRef!: ElementRef;
  public chart: any;

  // Set all starting metrics to zero as requested
  metrics = { totalRevenue: 0, activeListings: 0, podSyncs: 0 };
  myProducts: any[] = [];
  
  isModalOpen = false;
  uploadStep = 1;
  isUploading = false;

  // Proper object structure to prevent "undefined" errors
  newProduct = { 
    name: '', 
    price: null as number | null, 
    category: 'digital', 
    type: '', 
    file: null as File | null,
    fileUrl: '' 
  };

  constructor(
    private firestore: AngularFirestore,
    private storage: AngularFireStorage,
    public auth: AuthService
  ) { }

  ngOnInit(): void {
    this.loadMyProducts();
  }

  loadMyProducts() {
    // Only fetch products created by the current user
    this.firestore.collection('products', ref => 
      ref.where('creatorId', '==', this.auth.userData.uid)
    ).valueChanges().subscribe(data => {
      this.myProducts = data;
      this.metrics.activeListings = data.length;
    });
  }

  ngAfterViewInit(): void {
    this.renderChart();
  }

  // --- Firebase Wiring ---
  async submitProduct() {
    // Safety Lock: Only Admin can upload for now
    if (this.auth.userRole !== 'ADMIN') {
      alert("Portfolio Mode: Only Admin accounts can currently finalize listings.");
      return;
    }

    if (!this.newProduct.name || !this.newProduct.file) return;
    
    this.isUploading = true;
    const productId = this.firestore.createId();
    const filePath = `products/${this.auth.userData.uid}/${productId}_${this.newProduct.file.name}`;
    const fileRef = this.storage.ref(filePath);
    const task = this.storage.upload(filePath, this.newProduct.file);

    task.snapshotChanges().pipe(
      finalize(() => {
        fileRef.getDownloadURL().subscribe(url => {
          this.saveToFirestore(productId, url);
        });
      })
    ).subscribe();
  }

  private saveToFirestore(id: string, url: string) {
    const productData = {
      id,
      creatorId: this.auth.userData.uid,
      name: this.newProduct.name,
      price: this.newProduct.price,
      category: this.newProduct.category,
      type: this.newProduct.type,
      fileUrl: url,
      status: 'Active',
      createdAt: new Date()
    };

    this.firestore.collection('products').doc(id).set(productData).then(() => {
      this.isUploading = false;
      this.closeModal();
    });
  }

  // --- UI Controls ---
  renderChart() {
    this.chart = new Chart(this.chartRef.nativeElement, {
      type: 'line',
      data: {
        labels: ['Week 1', 'Week 2', 'Week 3', 'Week 4'],
        datasets: [{
          data: [0, 0, 0, 0], // Zeroed out for now
          label: 'Sales Activity',
          borderColor: '#d4af37',
          backgroundColor: 'rgba(212, 175, 55, 0.1)',
          fill: true,
          tension: 0.4
        }]
      },
      options: { responsive: true, maintainAspectRatio: false }
    });
  }

  addProduct() { this.uploadStep = 1; this.isModalOpen = true; }
  closeModal() { this.isModalOpen = false; this.resetForm(); }
  selectProductType(type: string) { this.newProduct.type = type; this.uploadStep = 2; }
  onFileSelected(event: any) { this.newProduct.file = event.target.files[0]; }
  resetForm() { 
    this.newProduct = { name: '', price: null, category: 'digital', type: '', file: null, fileUrl: '' }; 
  }
}