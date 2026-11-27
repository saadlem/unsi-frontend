import { Component, inject } from '@angular/core';
import { AdminToastService } from '../../services/admin-toast.service';

@Component({
  selector: 'app-admin-toast',
  standalone: true,
  templateUrl: './admin-toast.component.html',
  styleUrl: './admin-toast.component.css'
})
export class AdminToastComponent {
  readonly toast = inject(AdminToastService);
}
