import { NgModule } from '@angular/core';
import { Routes, RouterModule } from '@angular/router';
import { HomeComponent } from './home/home.component';
import { AboutComponent } from './about/about.component';
import { MusicComponent } from './music/music.component';
import { StoreComponent } from './store/store.component';
import { NewsComponent } from './news/news.component';
// import { LoginComponent } from './login/login.component';
import { CartComponent } from './components/cart/cart.component';
// import { ProfileComponent } from './profile/profile.component';
import { CheckoutComponent } from './components/checkout/checkout.component';
import { RegistrationComponent } from './registration/registration.component';
// import { AuthGuard } from './auth.guard';
import { VerifyEmailComponent } from './verify-email/verify-email.component';
import { DashboardComponent } from './components/dashboard/dashboard.component';
import { UserProfileComponent } from './user-profile/user-profile.component';
import { ProductComponent } from './components/product/product.component';
import { ArtistsComponent } from './artists/artists.component';
import { PodcastComponent } from './podcast/podcast.component';
import { MusicEventConcertPromotionComponent } from './music-event-concert-promotion/music-event-concert-promotion.component';
import { PromoteYourLessonsComponent  } from './promote-your-lessons/promote-your-lessons.component';
import { ForgotPasswordComponent } from './components/forgot-password/forgot-password.component';
import { SignInComponent } from './components/sign-in/sign-in.component';
import { SignUpComponent } from './components/sign-up/sign-up.component';
import { AuthGuard } from './shared/guard/auth.guard';
import { CheckoutSuccessComponent } from './checkout-success/checkout-success.component';
import { OverviewComponent } from './components/dashboard/pages/overview/overview.component';
import { WalletComponent } from './components/dashboard/pages/wallet/wallet.component';
import { RepertoireComponent } from './components/dashboard/pages/repertoire/repertoire.component';
import { StoreManagerComponent } from './components/dashboard/pages/store-manager/store-manager.component';




const routes: Routes = [
  { path: '', component: HomeComponent },
  { path: 'about', component: AboutComponent },
  { path: 'music', component: MusicComponent },
  { path: 'store', component: StoreComponent },
  { path: 'news', component: NewsComponent },
  // { path: 'login', component: LoginComponent },
  { path: 'register', component: RegistrationComponent },
  // { path: '', redirectTo: 'login', pathMatch: 'full' },
  { path: 'cart', component: CartComponent },
  { path: 'checkout', component: CheckoutComponent },
  { path: 'checkout-success', component: CheckoutSuccessComponent },
  { path: 'profile', component: UserProfileComponent, canActivate: [AuthGuard] },
  { path: 'verify-email', component: VerifyEmailComponent },
  { path: 'forgot-password', component: ForgotPasswordComponent },
  // { path: 'dashboard', component: DashboardComponent, canActivate: [AuthGuard] },
  { path: 'products', component: ProductComponent },
  { path: 'artist', component: ArtistsComponent },
  { path: 'podcast', component: PodcastComponent },
  { path: 'music-events', component: MusicEventConcertPromotionComponent },
  { path: 'promote-your-lessons', component: PromoteYourLessonsComponent },
  { path: 'sign-in', component: SignInComponent },
  { path: 'sign-up', redirectTo: 'register', pathMatch: 'full' },
  { 
  path: 'dashboard',
  component: DashboardComponent,
  canActivate: [AuthGuard], 
  children: [
    { path: '', component: OverviewComponent }, // Default view
    { path: 'repertoire', component: RepertoireComponent },
    
    // Role-protected children
    { 
      path: 'wallet', 
      component: WalletComponent,
      data: { roles: ['CREATOR', 'ADMIN'] } 
    },
    { 
      path: 'store-manager', 
      component: StoreManagerComponent,
      data: { roles: ['CREATOR', 'ADMIN'] } 
    }
  ]
},
  
{ path: '**', redirectTo: '' }
  // { path: 'user-profile', component: UserProfileComponent, canActivate: [AuthGuard] },
];

@NgModule({
  imports: [RouterModule.forRoot(routes, {
      // This is the magic part for your scrolling
      anchorScrolling: 'enabled', 
      scrollPositionRestoration: 'enabled', // Helpful for when you hit 'back'
      scrollOffset: [0, 64] // Optional: if you have a sticky header, add its height here
    })],
  exports: [RouterModule]
})
export class AppRoutingModule { }
