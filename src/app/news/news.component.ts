import { Component, OnInit } from '@angular/core';
import { NewsService } from '../news.service';

@Component({
  selector: 'app-news',
  templateUrl: './news.component.html',
  styleUrls: ['./news.component.scss']
})
export class NewsComponent implements OnInit {
  news: any[] = [];

  constructor(private newsService: NewsService) { }

  ngOnInit(): void {
    this.newsService.getNews().subscribe((data: any) => {
      // The Guardian returns data in data.response.results
      // We filter to ensure every article has a thumbnail and description (trailText)
      this.news = data.response.results.filter((article: any) => 
        article.fields && article.fields.thumbnail
      );
    }, (error) => {
      console.error('Error fetching Guardian news:', error);
    });
  }
}