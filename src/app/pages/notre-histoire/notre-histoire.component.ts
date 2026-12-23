import { Component, OnInit, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { SeoService } from '../../services/seo.service';
import { TranslatePipe } from '../../pipes/translate.pipe';
import { RevealDirective } from '../../directives/reveal.directive';
import { PageThemeDirective } from '../../directives/page-theme.directive';

@Component({
  selector: 'app-notre-histoire',
  standalone: true,
  imports: [RouterLink, TranslatePipe, RevealDirective, PageThemeDirective],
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
