import { Component } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { AuthService } from '../services/auth.service';
import { Router } from '@angular/router';

@Component({
  selector: 'app-registration',
  templateUrl: './registration.component.html',
  styleUrls: ['./registration.component.scss']
})
export class RegistrationComponent {
  registerForm: FormGroup;

  constructor(
    private formBuilder: FormBuilder,
    private authService: AuthService,
    private router: Router
  ) {
    this.registerForm = this.formBuilder.group({
  fullName: ['', [Validators.required]],
  email: ['', [Validators.required, Validators.email]],
  password: ['', [Validators.required, Validators.minLength(6)]],
  confirmPassword: ['', [Validators.required]],
  subscribeToNewsletter: [false] // Defaulted to off
}, { validator: this.passwordMatchValidator });
  }

  passwordMatchValidator(fg: FormGroup) {
    return fg.get('password')?.value === fg.get('confirmPassword')?.value ? null : { 'mismatch': true };
  }

  async onSubmit() {
  if (this.registerForm.valid) {
    const { email, password, fullName, subscribeToNewsletter } = this.registerForm.value;
    
    try {
      // 1. Wait for the account to be created
      const result = await this.authService.SignUp(email, password);
      
      // 2. Now 'result' contains the user object from Firebase
      if (result && result.user) {
        await this.authService.SetUserData(result.user, { 
          displayName: fullName, 
          newsletterSubscribed: subscribeToNewsletter 
        });
        
        // 3. Navigate only after the database is updated
        this.router.navigate(['/dashboard']);
      }
    } catch (error) {
      console.error("Enrollment failed:", error);
    }
  }
}
}