import { Routes } from '@angular/router';
import { HomeComponent } from './components/home-component/home-component';
import { gameGuard } from './guards/game-guard/game-guard';
import { endGuardGuard } from './guards/end-guard/end-guard-guard';
import { adminGuard } from './guards/admin-guard/admin-guard-guard';

export const routes: Routes = [
  { path: '', redirectTo: 'home', pathMatch: 'full' },
  { path: 'home', component: HomeComponent },
  {
    path: 'login',
    loadComponent: () =>
      import('./components/login-component/login-component').then((m) => m.LoginComponent),
  },
  {
   path: 'register',
   loadComponent: () =>
     import('./components/register-component/register-component').then((m) => m.RegisterComponent),
  },
  {
  path: 'game',
  loadComponent: () =>
    import('./components/game-component/game-component').then((m) => m.GameComponent),
  canActivate: [gameGuard],
},
  
  
  {
    path: 'end',
    loadComponent: () =>
      import('./components/end-component/end-component').then((m) => m.EndComponent),
    canActivate: [endGuardGuard],
  },
  {
    path: 'failed',
    loadComponent: () =>
      import('./components/failed-component/failed-component').then(
        (m) => m.FailedComponent,
      ),
  },
  {
  path: 'admin',
  loadComponent: () =>
    import('./components/admin-component/admin-component').then((m) => m.AdminComponent),
  canActivate: [adminGuard],
},

  { path: '**', redirectTo: 'home' },
];
