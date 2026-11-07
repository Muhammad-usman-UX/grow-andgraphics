import { createFileRoute } from '@tanstack/react-router';
export const Route = createFileRoute('/api/public/stripe-webhook')({ server: { handlers: { POST: () => new Response('Payments are paused for the free launch.', { status: 410 }) } } });
