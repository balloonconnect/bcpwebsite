// Default policy text. Each policy can be overridden from Admin → Website Settings
// (settings key `policy_<slug>`). Business-specific figures (advance %, fees, timelines)
// are deliberately NOT invented here — they are stated in each client's written quotation.
export const POLICY_DEFAULTS: Record<string, { title: string; body: string }> = {
  booking: {
    title: "Booking Policy",
    body: `How a booking works
Every shoot starts with an enquiry. After we understand your date, location and requirements, BCP sends you a written quotation with the package, deliverables, price and payment schedule.

When is a booking confirmed?
A booking is confirmed only when BCP has approved it in writing (WhatsApp or email) and the advance stated in your quotation has been received. Submitting an enquiry form does not reserve a date.

Payments
The advance, balance amounts and due dates are listed in your quotation. Please keep payment receipts; BCP will acknowledge each payment.

Changes to requirements
If your requirements change after booking (extra hours, locations, prints or videos), we'll share a revised quotation before the work is done.`,
  },
  cancellation: {
    title: "Cancellation & Rescheduling Policy",
    body: `Rescheduling
Plans change — please tell us as early as possible. We'll do our best to move your booking to a new date, subject to availability. Any difference in package or travel costs will be confirmed in writing first.

Cancellation by the client
Cancellation terms, including whether any part of the advance can be refunded or adjusted, are stated in your quotation. Please read them before paying the advance.

Cancellation by BCP
If BCP ever has to cancel because of circumstances beyond our control, we will offer an alternative photographer or date, or refund the amounts paid for services not delivered.

Weather and venue changes
For outdoor shoots affected by weather, we'll agree a new date or an indoor alternative together.`,
  },
  "photography-terms": {
    title: "Photography Terms",
    body: `Scope of work
The services, number of edited photographs, albums, videos and delivery timelines are those listed in your package or written quotation.

Selection and editing
You'll select photographs for editing and the album through your private Client Gallery. Editing follows BCP's natural, consistent style.

Delivery
Final photographs are delivered through the Client Gallery or another agreed method. Please download and back up your photos once delivered — gallery access may expire after the period stated in your quotation.

Copyright and use
BCP retains copyright of the photographs. You may use your photos for personal purposes and share them on social media with credit to @balloon_connect_photography. BCP will only use your photos in its portfolio or on social media with your permission.

Raw files
Unedited raw files are not included unless stated in your quotation.`,
  },
  privacy: {
    title: "Privacy Policy",
    body: `What we collect
When you send an enquiry we collect your name, mobile number, email (optional), the type of shoot, dates, location, budget range and any message you write.

Why we collect it
Only to respond to your enquiry, prepare quotations, plan and deliver your shoot, and keep records of bookings and payments.

Your photographs
Client photos are stored in a private, access-controlled gallery. Only you (with your gallery reference and password) and authorised BCP staff can view them. Client photos are never published without your permission.

Sharing
We don't sell or share your details with advertisers. Data is stored with our hosting providers (Vercel and Supabase) under their security controls.

Cookies
This website uses only essential browser storage (for example, to keep you signed in to your Client Gallery). No analytics or advertising cookies are used.

Your choices
To update or delete your information, contact balloonconnectcbe@gmail.com or WhatsApp +91 7094295334.`,
  },
};
