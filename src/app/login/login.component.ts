import { Component } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { AngularFireAuth } from '@angular/fire/compat/auth';

import { Router } from '@angular/router';

@Component({
  selector: 'app-login',
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.css']
})
export class LoginComponent {
  loginForm: FormGroup;

  constructor(
    private formBuilder: FormBuilder,
    private auth: AngularFireAuth,
    private router: Router
  ) {
    this.loginForm = this.formBuilder.group({
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required]],
      rememberMe: [false],
      action: ['login']
    });
  }

  onSubmit() {
    if (this.loginForm.valid) {
      const { email, password } = this.loginForm.value;
      const isLogin = this.loginForm.value.action === 'login';

      if (isLogin) {
        this.auth.signInWithEmailAndPassword(email, password)
          .then(() => {
            console.log('Login successful');
            this.router.navigate(['/']);
          })
          .catch((error) => {
            console.error(error);
            // Handle sign-in error
          });
      } else {
        // Handle signup logic if needed
      }
    }
  }

  switchAction() {
    const newAction = this.loginForm.value.action === 'login' ? 'signup' : 'login';
    this.loginForm.patchValue({ action: newAction });
  }
}
