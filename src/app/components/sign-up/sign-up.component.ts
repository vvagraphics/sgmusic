import { Component, OnInit } from '@angular/core';
import { AuthService } from "../../services/auth.service";
@Component({
  selector: 'app-sign-up',
  templateUrl: './sign-up.component.html',
  styleUrls: ['./sign-up.component.scss']
})
export class SignUpComponent implements OnInit {

   email: string = '';
  password: string = '';


  constructor(
    public authService: AuthService
  ) { }


   onSignUp() {
    this.authService.SignUp(this.email, this.password)
      .then(() => {
        // Sign up successful
        // You can redirect to a different page or show a success message
      })
      .catch((error) => {
        // Handle sign up error
        console.log(error);
        // You can display an error message to the user
      });
  }


  
  ngOnInit() { }
}