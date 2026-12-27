# ARK Modesty

The website for ARK Modesty, a hijab shop.

- **Shop:** https://ark-modesty.netlify.app
- **Admin page:** https://ark-modesty.netlify.app/admin

You run the whole shop from the admin page. You never need to change anything here on GitHub.

## Logging in

1. Go to the admin page.
2. Click **Login with Netlify Identity**.
3. Enter the email (arkmodesty.za@gmail.com) and your password.

Forgot your password? Click **Forgot password?** on the login box and follow the email.

## Adding a hijab

1. Open **Shop**, then **Hijabs (products)**.
2. Click **Add hijab** and fill in the name, colour, price and photo.
3. Click **Publish**, then **Publish now**.
4. Wait a minute or two, then refresh the shop.

Use portrait photos, about 1200 pixels wide. Big phone photos make the shop slow.

## Changing a hijab

Open **Shop**, then **Hijabs (products)**, and click the hijab.

- **Change the price, name or photo:** edit it and publish.
- **Sold out:** switch off **In stock** and publish. It stays on the shop as Sold out.
- **Remove it:** click the bin icon on its row and publish.
- **Change the order:** drag hijabs up or down, then publish.

## Changing settings

Open **Shop**, then **Shop settings and colours**. Here you can change:

- the WhatsApp number orders go to (27, then the number without its first 0, no spaces)
- the delivery fee and free delivery amount
- the colours and logo
- the wording on the shop, your email and Instagram

Change what you need and publish.

## Card payments with Yoco (optional)

Customers can pay by card, Apple Pay or Google Pay through Yoco.

1. Sign up for Yoco and set up your **Payment Page** in the Yoco App. This is one link where customers type the amount.
2. Copy the Payment Page link.
3. In the admin page, open **Shop settings and colours**, switch on **Card payments with Yoco**, paste the link, and publish.

Customers then choose card or EFT at checkout. After sending their order on WhatsApp, card customers get a **Pay with Yoco** button and are told the exact amount to enter. The WhatsApp order says which way they chose to pay.

Always check the payment in your Yoco App before sending the order. Never paste a secret key or password into the admin page: everything there is public.

To stop card payments, switch it off again and publish.

## When an order comes in

Orders arrive on WhatsApp with the items, total and delivery address.

1. Check you have the items.
2. Reply with your banking details or a payment link.
3. Wait until the money is in your account. A screenshot is not proof.
4. Send the order and share the tracking number.

## Good to know

- Changes take a minute or two to show on the shop.
- The shop is free on Netlify's free plan. Check **Usage and billing** in Netlify once a month.
- Don't use Netlify's AI agent or **Edit page**. It uses the same credits that keep the shop online.
- Don't edit files here on GitHub. The admin page does it for you.
- Something broken? In Netlify, open the project's deploys and publish the last one that worked.

---

**For a web developer:** a static site (HTML, CSS, JavaScript) hosted on Netlify. Products and settings live in `data/products.json` and `data/settings.json`, edited through Decap CMS at `/admin` (config in `admin/config.yml`), with Netlify Identity and Git Gateway for login. Orders go out as a pre-filled WhatsApp message from `js/app.js`.
