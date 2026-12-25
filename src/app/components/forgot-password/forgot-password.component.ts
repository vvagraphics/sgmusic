import { Component } from '@angular/core';
import { AuthService } from '../../services/auth.service';


@Component({
  selector: 'app-forgot-password',
  templateUrl: './forgot-password.component.html',
  styleUrls: ['./forgot-password.component.scss']
})
export class ForgotPasswordComponent {
  message: string = '';
  isError: boolean = false;
  isLoading: boolean = false;


  constructor(public authService: AuthService) { }


  async onResetPassword(email: string) {
    if (!email) {
      this.setFlashMessage("Please provide your enrollment email.", true);
      return;
    }


    this.isLoading = true;
    this.message = '';


    try {
      await this.authService.ForgotPassword(email);
      // Modern generic message for security
      this.setFlashMessage("If this address is enrolled, a recovery link has been dispatched.", false);
    } catch (error: any) {
      // Check for specific Firebase error codes
      if (error.code === 'auth/user-not-found') {
        this.setFlashMessage("This email is not recognized in our records.", true);
      } else {
        this.setFlashMessage("The connection was interrupted. Please try again.", true);
      }
    } finally {
      this.isLoading = false;
    }
  }


  private setFlashMessage(text: string, error: boolean) {
    this.message = text;
    this.isError = error;
  }
}



