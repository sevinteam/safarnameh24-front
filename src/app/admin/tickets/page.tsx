import { redirect } from 'next/navigation';

export default function LegacyAdminTicketsRedirect() {
  redirect('/admins/ticketings');
}
