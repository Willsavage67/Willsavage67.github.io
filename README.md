# CAD&CAM

A responsive, static JavaScript website for a custom CAD design service. It is ready to publish from the root of a GitHub repository with GitHub Pages.

## Before publishing

1. Open `app.js` and replace `YOUR_EMAIL_ADDRESS` in `CONTACT_EMAIL` with the email address that should receive project requests. The request form opens the customer's email app with all submitted details filled in; they still need to send the message. GitHub Pages cannot receive or send email by itself.
2. Publish the repository root with GitHub Pages: **Settings → Pages → Deploy from a branch**, then choose the branch and `/ (root)`.
3. In **Settings → Pages → Custom domain**, enter `CADCAM.services`. The `CNAME` file is already included here.
4. At the domain's DNS provider, point the apex (`@`) at GitHub Pages with the four `A` records below. Remove conflicting apex records. DNS can take time to propagate.

   | Type | Name | Value |
   | --- | --- | --- |
   | A | @ | 185.199.108.153 |
   | A | @ | 185.199.109.153 |
   | A | @ | 185.199.110.153 |
   | A | @ | 185.199.111.153 |

5. After GitHub verifies the DNS and provisions the certificate, enable **Enforce HTTPS** in **Settings → Pages**. GitHub's current custom-domain steps are in its [Pages documentation](https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/managing-a-custom-domain-for-your-github-pages-site); HTTPS enforcement is described [here](https://docs.github.com/en/pages/getting-started-with-github-pages/securing-your-github-pages-site-with-https).

## Viewer and delivery links

The JavaScript 3D viewer opens customer STL and OBJ files, supports drag-to-rotate and scroll-to-zoom, and exports the loaded design as STL or OBJ with the selected scale and unit conversion. The viewer loads Three.js and its file helpers from jsDelivr, so those features need an internet connection.

For a straightforward delivery link, put a customer's design file in a public `deliveries/` folder in the published repository, then send them `https://CADCAM.services/?model=deliveries/filename.stl` (or `.obj`). GitHub Pages files are public and this URL is not access-controlled. Remove delivered files from the repository when they should no longer be public. The customer can also open the viewer and choose a local STL or OBJ file.

The site explains that the designer reviews complexity, sends the quote, and starts work after approval and payment. It does not charge cards: payment needs a payment provider/account and a separate checkout integration. The static request form and site also do not send mail automatically; requests are handed to the customer's email app as described above.
