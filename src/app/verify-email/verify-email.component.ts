import { Component, OnInit } from '@angular/core';
import { AuthService } from '../services/auth.service';

@Component({
  selector: 'app-verify-email',
  templateUrl: './verify-email.component.html',
  styleUrls: ['./verify-email.component.css'],
})
export class VerifyEmailComponent implements OnInit {
  
  constructor(public authService: AuthService) {}

  ngOnInit(): void {
    // No more tokens to parse! 
    // Firebase handles the actual verification via the email link.
  }

  // Optional: Add a button in your HTML to resend the email if they didn't get it
  resendVerificationEmail() {
    this.authService.SendVerificationMail();
  }
}