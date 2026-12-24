/** The channel for the prototype. The channel and its posts are made up. */
export type Post = {
  day: string; time: string; views: string;
  /** A picture name and its height for a width of 300 pt. */
  photo?: string; tall?: number;
  title?: string; text?: string;
};

export const CHANNEL = { name: 'Notes on Print', status: '38,412 subscribers', avatar: 'avatar' };

export const POSTS: Post[] = [
  { day: 'December 20', time: '19:02', views: '24.6K', text: 'Thank you for all the letters about the old press. We read every one of them, and the best stories will go into the spring issue.' },
  { day: 'December 21', time: '10:15', views: '22.8K', text: 'The workshop is open on Saturday from 11 to 4. Come and print something small.' },
  {
    day: 'December 21', time: '18:05', views: '21.3K', photo: 'blank', tall: 210,
    title: 'Before you print a book',
    text: 'Ask for a blank copy first. Same paper, same number of pages, no ink. You will feel the weight and see if it opens flat.\n\nThen print one sheet with the darkest photo. Screens show more in the shadows than paper does.\n\nLast, hold the blank copy and look where your thumbs are. Nothing important should be there.',
  },
  { day: 'December 22', time: '10:12', views: '19.8K', photo: 'type', tall: 311, text: 'Wood type from a shop that closed in the seventies. Every letter is here, even the accents.' },
  { day: 'December 22', time: '17:40', views: '18.1K', text: 'Which do you read more often, pocket size or large? We are choosing the format for the next book.' },
  { day: 'December 23', time: '09:30', views: '15.9K', photo: 'loupe', tall: 320, text: 'Checking the blue. It always looks calmer on paper.' },
  { day: 'December 23', time: '14:02', views: '14.4K', photo: 'press', tall: 202, text: 'The press is back after repair. Two days of quiet are over.' },
  { day: 'December 23', time: '19:15', views: '12.7K', text: 'We are closed on December 25 and 26. Orders go out again on the 28th.' },
  { day: 'Today', time: '09:20', views: '8.4K', photo: 'papers', tall: 300, text: 'Paper for the spring series. The red one sold out last time, so we took twice as much.' },
  { day: 'Today', time: '12:45', views: '5.2K', photo: 'binding', tall: 200, text: 'First copy off the table.' },
  { day: 'Today', time: '16:30', views: '1.9K', text: 'Tomorrow: how to choose thread for sewing.' },
];
