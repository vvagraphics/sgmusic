import { Component, OnInit, OnDestroy } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from "../../services/auth.service";

@Component({
  selector: 'app-verify-email',
  templateUrl: './verify-email.component.html',
  styleUrls: ['./verify-email.component.scss']
})
export class VerifyEmailComponent implements OnInit, OnDestroy {
  checkInterval: any;
  isChecking = false;

  constructor(
    public authService: AuthService,
    private router: Router
  ) { }

  ngOnInit() {
    // Automatically poll every 5 seconds to see if they clicked the link
    this.checkInterval = setInterval(() => {
      this.checkVerification();
    }, 5000);
  }

  ngOnDestroy() {
    // Clean up the interval when the component is destroyed
    if (this.checkInterval) {
      clearInterval(this.checkInterval);
    }
  }

  async checkVerification() {
    if (this.isChecking) return;
    this.isChecking = true;

    const isVerified = await this.authService.reloadUserData();
    if (isVerified) {
      clearInterval(this.checkInterval);
      this.router.navigate(['/dashboard']); // Route to dashboard once verified
    }

    this.isChecking = false;
  }

  // Manual fallback button
  async manualCheck() {
    await this.checkVerification();
  }
}