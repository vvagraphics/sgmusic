import { Injectable } from '@angular/core';
import { ActivatedRouteSnapshot, CanActivate, Router, RouterStateSnapshot, UrlTree } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { Observable, of } from 'rxjs';
import { map, take, switchMap } from 'rxjs/operators';

@Injectable({
  providedIn: 'root'
})
export class AuthGuard implements CanActivate {

  constructor(private authService: AuthService, private router: Router) { }

  canActivate(
    route: ActivatedRouteSnapshot, 
    state: RouterStateSnapshot
  ): Observable<boolean | UrlTree> {
    
    // Use the currentUser$ observable to wait for the latest state
    return this.authService.currentUser$.pipe(
      take(1), // Take the first emitted value and complete
      map(user => {
        // 1. Check if user exists (is logged in)
        if (!user) {
          this.authService.redirectUrl = state.url;
          return this.router.parseUrl('/sign-in');
        }

        // 2. Check Roles
        const expectedRoles = route.data['roles'] as Array<string>;
        if (expectedRoles && expectedRoles.length > 0) {
          // Check the role directly from the user object emitted by the observable
          const currentRole = user.role || 'BUYER';
          
          if (!expectedRoles.includes(currentRole)) {
            console.warn('Access Denied: Required role missing.');
            return this.router.parseUrl('/dashboard');
          }
        }

        return true; // All checks passed
      })
    );
  }
}