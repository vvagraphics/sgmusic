import { BrowserAnimationsModule } from '@angular/platform-browser/animations';
import { BrowserModule } from '@angular/platform-browser';
import { NgModule } from '@angular/core';
// import { BrowserAnimationsModule } from '@angular/platform-browser/animations';
import { AppComponent } from './app.component';
import { AboutComponent } from './about/about.component';
import { CommonModule } from '@angular/common';
import { MusicComponent } from './music/music.component';
import { StoreComponent } from './store/store.component';
import { NewsComponent } from './news/news.component';
// import { LoginComponent } from './login/login.component';
import { CartComponent } from './components/cart/cart.component';
import { ProfileComponent } from './profile/profile.component';
import { HomeComponent } from './home/home.component';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatSidenavModule } from '@angular/material/sidenav';
import { MatListModule } from '@angular/material/list';
import { MatGridListModule } from '@angular/material/grid-list';
import { MatCardModule } from '@angular/material/card';
import { MatDividerModule } from '@angular/material/divider';
import { AppRoutingModule } from './app-routing.module';
import { FooterComponent } from './footer/footer.component';
import { FlexLayoutModule } from '@angular/flex-layout';
import { TimeagoModule } from 'ngx-timeago';
import { MomentModule } from 'ngx-moment';
import { FormsModule } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatTooltipModule } from '@angular/material/tooltip';
// import { ProductListComponent } from './product-list/product-list.component';
import { RegistrationComponent } from './registration/registration.component';
import { HttpClientModule, HTTP_INTERCEPTORS } from '@angular/common/http';
import { AuthInterceptor } from './auth.interceptor';
import { MatInputModule } from '@angular/material/input';
import { ReactiveFormsModule } from '@angular/forms';
import { MiniPlayerComponent } from './mini-player/mini-player.component';
// import { NewsfeedComponent } from './newsfeed/newsfeed.component';
import { MatMenuModule } from '@angular/material/menu';
import { LimitedDealCardComponent } from './limited-deal-card/limited-deal-card.component';
import { LyricAnalysisCardComponent } from './lyric-analysis-card/lyric-analysis-card.component';
// import { DashboardComponent } from './dashboard/dashboard.component';
import { VerifyEmailComponent } from './verify-email/verify-email.component';
import { UserProfileComponent } from './user-profile/user-profile.component';
import { ProductComponent } from './components/product/product.component';
import { CheckoutComponent } from './components/checkout/checkout.component';
import { MatSnackBarModule } from '@angular/material/snack-bar';
import { ArtistCardComponent } from './artist-card/artist-card.component';
import { ArtistsComponent } from './artists/artists.component';
import { PodcastComponent } from './podcast/podcast.component';
import { MusicEventConcertPromotionComponent } from './music-event-concert-promotion/music-event-concert-promotion.component';
import { PromoteYourLessonsComponent } from './promote-your-lessons/promote-your-lessons.component';
import { FilterByCategoryPipe } from './filter-by-category.pipe';
import { AngularFireModule } from '@angular/fire/compat';
import { AngularFireAuthModule } from '@angular/fire/compat/auth';
import { AngularFireStorageModule } from '@angular/fire/compat/storage';
import { AngularFirestoreModule } from '@angular/fire/compat/firestore';
import { AngularFireDatabaseModule } from '@angular/fire/compat/database';
import { environment } from '../environments/environment';
import { SignInComponent } from './components/sign-in/sign-in.component';
import { SignUpComponent } from './components/sign-up/sign-up.component';
import { ForgotPasswordComponent } from './components/forgot-password/forgot-password.component';
import { AuthService } from "./services/auth.service";
import { CheckoutSuccessComponent } from './checkout-success/checkout-success.component';
import { BaseChartDirective, provideCharts, withDefaultRegisterables } from 'ng2-charts';
import { DashboardModule } from './components/dashboard/dashboard.module';
import { MinutesSecondsPipe } from './mini-player/minutes-seconds.pipe';
import { MatSliderModule } from '@angular/material/slider';
import { provideFirebaseApp, initializeApp } from '@angular/fire/app';
import { provideFirestore, getFirestore } from '@angular/fire/firestore';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { SecureBlobPipe } from './secure-blob.pipe';
import { VisualizerComponent } from './visualizer/visualizer.component';









@NgModule({
  declarations: [
    AppComponent,
    HomeComponent,
    AboutComponent,
    MusicComponent,
    StoreComponent,
    NewsComponent,
    // LoginComponent,
    CartComponent,
    ProfileComponent,
    FooterComponent,
    RegistrationComponent,
    MiniPlayerComponent,
    ForgotPasswordComponent,
    LimitedDealCardComponent,
    LyricAnalysisCardComponent,
    VerifyEmailComponent,
    UserProfileComponent,
    ProductComponent,
    CheckoutComponent,
    ArtistCardComponent,
    ArtistsComponent,
    ArtistCardComponent,
    ArtistsComponent,
    PodcastComponent,
    MusicEventConcertPromotionComponent,
    PromoteYourLessonsComponent,
    FilterByCategoryPipe,
    SignInComponent,
    SignUpComponent,
    CheckoutSuccessComponent,
    MinutesSecondsPipe,
    SecureBlobPipe,
    VisualizerComponent,
  ],
  imports: [
    DashboardModule,
    BrowserModule,
    BrowserAnimationsModule,
    CommonModule,
    BaseChartDirective,
    FormsModule,
    MatProgressBarModule,
    MatToolbarModule,
    MatButtonModule,
    MatIconModule,
    MatSidenavModule,
    MatSliderModule,
    MatListModule,
    MatGridListModule,
    MatCardModule,
    MatDividerModule,
    MatFormFieldModule,
    MatSelectModule,
    MatInputModule,
    MatMenuModule,
    MatSnackBarModule,
    MatTooltipModule,
    BaseChartDirective,
    ReactiveFormsModule,
    FlexLayoutModule,
    MomentModule,
    HttpClientModule,
    FormsModule,
    TimeagoModule.forRoot(),
    AngularFireModule.initializeApp(environment.firebaseConfig),
    AngularFireAuthModule,
    AngularFirestoreModule,
    AngularFireStorageModule,
    AngularFireDatabaseModule,
    MatProgressSpinnerModule,
    AppRoutingModule,
    provideFirebaseApp(() => initializeApp(environment.firebaseConfig)),
    provideFirestore(() => getFirestore())
    
  ],
  providers: [AuthService, provideCharts(withDefaultRegisterables())],

  bootstrap: [AppComponent]
})
export class AppModule { }
// { provide: HTTP_INTERCEPTORS, useClass: AuthInterceptor, multi: true },