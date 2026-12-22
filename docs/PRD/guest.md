# Guests: visitors and customers without an account

Anyone who is not signed in: people browsing the site, people signing up or in, and **walk-in customers** who have not registered yet: staff create a customer account for them that is not activated yet (random password nobody knows), and they still receive WhatsApp messages and follow their order.

---

## 1. Public pages (`GUEST`)

- **GUEST-1** **Landing** (`/`): hero with a before/after comparison (free-license photos of shoes before and after cleaning, with each photo's source and license documented, until the shop provides its own), an order CTA, and a link to the Google rating, and an "is my area served?" check: the guest types a kecamatan name and reads in one line whether it is served (`service_areas`; case, a "Kec." prefix and small typos are forgiven; rate limited per IP, AREA-4); no map on the landing; the items we clean; how it works; the price list built from active services (SVC-1, "mulai dari" where flagged; a group with such a price says in one line that it is confirmed after inspection, because staff may charge more, STAFF-9); reviews; FAQ; footer with the shop's name, WhatsApp, address and weekly opening hours from the store settings, and one small line crediting the hero photos ("Foto: Pavel Ševela (CC BY-SA 3.0), JustinLiang522 (CC BY-SA 4.0), via Wikimedia Commons"), each name linked to its photo's source page.
- **GUEST-2** **Terms** (`/syarat`) and **privacy** (`/privasi`). The privacy page states which outside services receive which data (`shared.md` §11) and uses the shop details from the store settings.
- **GUEST-3** **SEO**: title, description and Open Graph on public pages; `/sitemap.xml` and `/robots.txt` list public pages only.

## 2. Order tracking without an account

- **GUEST-4** Anyone who is not the order's signed-in owner opens `/pesanan/:id` and is asked for the **last 4 digits of the order's phone number**. The right digits unlock that order for the current session only.
- **GUEST-5** Limits: 5 wrong tries per 15 minutes per IP and per order, 20 per order per 24 hours. Responses don't reveal whether an order exists.
- **GUEST-6** An unlocked order shows the same detail a signed-in customer sees (`customer.md` CUST-7), without the cancel button.
- **GUEST-14** **Track an order** (`/lacak`): anyone can enter an order number (accepts `UMC-00042`, `00042` or `42`) and the last 4 digits of the order's phone number. The right pair unlocks that order for the current session (as GUEST-4) and opens `/pesanan/:id`. The same limits as GUEST-5 apply, a wrong pair and an unknown number get the same answer, and the response never reveals whether an order exists. Linked from the landing nav ("Lacak" on phones, "Lacak Pesanan" on wide screens), the footer and the sign-in page.

## 3. Walk-in customers who have not registered

- **GUEST-7** A walk-in customer is identified by the name and phone number staff typed (`staff.md` STAFF-12). If that phone has no customer account, a customer account that is not activated is created for it; every order belongs to an account.
- **GUEST-8** They pay at the counter right after inspection (`staff.md` STAFF-14), never through a payment link, and receive no payment reminders.
- **GUEST-9** Their only message is "order received", **sent after the counter payment** (MSG-1). Its link opens the order page with the 4-digit unlock (GUEST-4). The counter receipt (STAFF-11) carries a QR code of the same link and the short address `/lacak`, so the customer can reach the order even when no message is sent.

## 4. Sign-up and sign-in (customers)

- **GUEST-10** **Register** (`/daftar`): name, WhatsApp number, password + confirmation, terms checkbox, Turnstile. The account is created only after the **WhatsApp OTP** (ACC-2) is confirmed on `/verifikasi`; until then the pending data lives server-side only. A number that already has a registered account is refused; a number whose walk-in account is not activated completes and activates that account (GUEST-13).
- **GUEST-11** **Sign in** (`/masuk`) as described in ACC-3. Only customer accounts are accepted here; staff and owner are pointed to `/staf/masuk`. After sign-in: the customer home.
- **GUEST-12** **Forgot password** (`/lupa-kata-sandi` → `/verifikasi` → `/kata-sandi-baru`): number, OTP, new password + confirmation. The response never reveals whether the number is registered ("Jika nomor terdaftar, kode dikirim via WhatsApp."). A reset signs out every other device (ACC-5). A walk-in account that is not activated counts as not registered.
- **GUEST-13** **Walk-in history follows the number.** Registering (GUEST-10) with a number whose walk-in account is not activated completes and activates that account (name and password), so the customer immediately sees their earlier walk-in orders. The OTP already proved the number belongs to them.

## 5. Pages

| Page                            | URL                                    |
| ------------------------------- | -------------------------------------- |
| Landing                         | `/`                                    |
| Terms, privacy                  | `/syarat`, `/privasi`                  |
| Sitemap, robots                 | `/sitemap.xml`, `/robots.txt`          |
| Order (unlock form or detail)   | `/pesanan/:id`                         |
| Track an order                  | `/lacak`                               |
| Register                        | `/daftar`                              |
| OTP verification (all purposes) | `/verifikasi`                          |
| Sign in                         | `/masuk`                               |
| Forgot password, new password   | `/lupa-kata-sandi`, `/kata-sandi-baru` |
