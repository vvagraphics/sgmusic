import { Component, OnInit } from '@angular/core';
import { AuthService } from '../../services/auth.service';


@Component({
  selector: 'app-sign-in',
  templateUrl: './sign-in.component.html',
  styleUrls: ['./sign-in.component.scss']
})
export class SignInComponent implements OnInit {
  email: string = '';
  password: string = '';


  constructor(public authService: AuthService) {}


  ngOnInit() {}


// sign-in.component.ts
onSignIn(email: string, pass: string) {
  this.authService.SignIn(email, pass);
}

  onGoogleAuth() {
    this.authService.GoogleAuth();
  }


  onTesterAuth() {
    this.authService.SignInAsTester();
  }
}



