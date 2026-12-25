import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common'; // <-- Fixes the 'currency' pipe error
import { FormsModule } from '@angular/forms';   // <-- Fixes the 'ngModel' errors
import { RouterModule } from '@angular/router';

import { DashboardComponent } from './dashboard.component';
import { OverviewComponent } from './pages/overview/overview.component';
import { WalletComponent } from './pages/wallet/wallet.component';
import { RepertoireComponent } from './pages/repertoire/repertoire.component';
import { StoreManagerComponent } from './pages/store-manager/store-manager.component';

@NgModule({
  declarations: [
    DashboardComponent,
    OverviewComponent,
    WalletComponent,
    RepertoireComponent,
    StoreManagerComponent
  ],
  imports: [
    CommonModule, 
    FormsModule,  
    RouterModule  
  ]
})
export class DashboardModule { }