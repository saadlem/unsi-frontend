import { Component, inject, OnInit } from '@angular/core';
import { SeoService } from '../../services/seo.service';
import { TranslatePipe } from '../../pipes/translate.pipe';

@Component({
  selector: 'app-notre-histoire',
  standalone: true,
  imports: [TranslatePipe],
  templateUrl: './notre-histoire.component.html',
  styleUrls: ['./notre-histoire.component.css']
})
export class NotreHistoireComponent implements OnInit {
  private seo = inject(SeoService);

  ngOnInit(): void {
    this.seo.updateTags({
      title: 'Notre Histoire',
      description:
        'L’âme d’UNSI — célébrer les petits moments du quotidien avec des objets pensés, chaleureux et joyeux.',
      url: '/notre-histoire'
    });
  }
}
