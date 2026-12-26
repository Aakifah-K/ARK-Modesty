# ARK Modesty website

A static shop site with a built-in admin page. The shop owner adds hijabs, uploads photos,
changes colours and wording, and sets delivery fees at `yoursite/admin`, without touching code.

## What's in the folder

    index.html           the shop page
    css/styles.css       styling
    js/app.js            filters, cart and WhatsApp checkout (reads the data files below)
    data/products.json   the hijabs (edited through /admin)
    data/settings.json   colours, wording, WhatsApp number, delivery fees (edited through /admin)
    images/uploads/      photos uploaded through /admin
    admin/index.html     the admin page
    admin/config.yml     the forms the admin page shows
    favicon.svg          browser tab icon

## How it works

When the owner presses Publish in /admin, the change is saved to the site's GitHub repository.
Netlify sees the change and republishes the site, usually within a minute or two.
The owner logs in with an email and password, so they never need to see GitHub.

## One-time setup (about 30 minutes)

Do these steps with the owner's own email address, so the accounts belong to them.

1. **GitHub.** Create a free account at github.com. Create a new private repository called
   `ark-modesty`. On the repository page, choose "uploading an existing file" and drag in
   everything inside this folder (not the folder itself), then commit.
2. **Netlify.** Create a free account at netlify.com and sign in with GitHub. Choose
   Add new site, then Import an existing project, then GitHub, and pick `ark-modesty`.
   Leave the build command empty and the publish directory as the root. Deploy.
3. **Turn on logins.** In the Netlify site, open Identity and enable it.
   Under Registration, set it to Invite only, so strangers cannot sign up.
   Under Services, enable Git Gateway.
4. **Invite the owner.** In Identity, choose Invite users and enter the owner's email.
   They click the link in the email, choose a password, and land in the admin page.
   They can invite helpers the same way later.
5. **First edits.** In /admin, open Shop settings and colours and enter the real WhatsApp number
   (27 followed by the number without its first 0). Replace the sample hijabs with real ones.
6. **Domain.** Register `arkmodesty.co.za` in the owner's name with a South African registrar,
   then add it under Domain management in Netlify and follow the DNS instructions.
   Netlify adds HTTPS automatically. Then update `site_url` and `display_url` in `admin/config.yml`.

## Everyday use for the owner

- Go to `arkmodesty.co.za/admin` and log in.
- **Add a hijab:** Hijabs (products), then Add hijab. Fill in the name, colour, price and
  upload a photo. Publish.
- **Sold out:** switch off In stock. The hijab stays on the shop marked Sold out.
- **Remove a hijab:** open it and use the delete (bin) button on that item. Publish.
- **Change colours or wording:** Shop settings and colours. Publish.
- Changes show on the shop within a minute or two. Refresh the page to see them.

## Notes

- Custom colours in settings replace the automatic dark mode, so the shop always uses
  the owner's chosen colours.
- The fabric and shade filter groups are fixed lists in `js/app.js` and `admin/config.yml`.
  Adding a new group means editing both files.
- Layout changes (new sections, different page structure) still need code.

## Testing on your own computer

The shop loads its data files, so open it through a small local server rather than
double-clicking index.html:

    python3 -m http.server 8000      # then visit http://localhost:8000

To try the admin page locally without logging in, also run `npx decap-server`
in this folder and visit http://localhost:8000/admin/.
