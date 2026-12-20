export interface ExampleRequest {
  id: string;
  title: string;
  text: string;
}

export const EXAMPLE_REQUESTS: readonly ExampleRequest[] = [
  {
    id: 'clinic-website',
    title: 'Clinic site & booking',
    text: 'Hi, we need a modern website for our dental clinic with appointment booking and a contact form. Something clean like Practo. I will send the photos and text next week, need it quickly within a reasonable budget.',
  },
  {
    id: 'bakery-store',
    title: 'Online bakery store',
    text: 'Looking to build an online store for our 5 product categories with Razorpay payments and user login. Maybe a blog later if possible. Budget around ₹40k and we want to launch by Friday.',
  },
  {
    id: 'saas-brand',
    title: 'SaaS landing & logo',
    text: 'Can you design a sleek logo and a 3-page landing page for our analytics tool? Similar to Linear. Not sure about the colors yet, we need a few illustrations and maybe dark mode.',
  },
] as const;
