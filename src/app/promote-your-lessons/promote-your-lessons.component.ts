import { Component } from '@angular/core';

interface Lesson {
  title: string;
  instructor: string;
  description: string;
  image: string;
}

interface Benefit {
  icon: string;
  title: string;
  description: string;
}

@Component({
  selector: 'app-promote-your-lessons',
  templateUrl: './promote-your-lessons.component.html',
  styleUrls: ['./promote-your-lessons.component.scss']
})
export class PromoteYourLessonsComponent {
  lessons: Lesson[] = [
    {
      title: 'Introduction to Piano',
      instructor: 'John Doe',
      description: 'Master the core foundations of classical and contemporary piano techniques with personalized guidance.',
      image: 'assets/image/lessons/11.jpg'
    },
    {
      title: 'Guitar for Beginners',
      instructor: 'Jane Doe',
      description: 'Unlock the fretboard and start playing your favorite songs with our structured beginner program.',
      image: 'assets/image/lessons/22.jpg'
    }
  ];

  instructorBenefits: Benefit[] = [
    {
      icon: 'public',
      title: 'Global Reach',
      description: 'Connect with students from across the globe through our premium digital concert hall platform.'
    },
    {
      icon: 'payments',
      title: 'Direct Revenue',
      description: 'Keep the majority of your earnings with our transparent, low-commission instructor model.'
    },
    {
      icon: 'verified',
      title: 'Brand Growth',
      description: 'Elevate your professional standing by featuring alongside world-renowned musical talents.'
    }
  ];
}