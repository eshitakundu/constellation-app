# Earning from the star map maker, without promoting it

**The product:** a free tool that draws the real night sky for a date and place. A one-time **print pack** unlocks two extra designs (Three nights, Sky and names), 11 print sizes as PDF or PNG, phone wallpaper, and removes the site credit. Buyers make their own posters in the browser, so there are no orders to fulfil.

**The honest outlook:** $0 for the first months is a likely result. Free star map tools and many Etsy sellers already exist. Without promotion, you depend on people who are already searching: on Etsy, where they come to buy, and on Google, where a new site takes months to be noticed. Everything below is one-time setup. If it earns nothing in six months, that is an answer, and it has cost you little.

## 1. Put it live

Merge the branch into `main`. Cloudflare deploys it. The free tool works straight away, and nothing is for sale until step 2 or 3.

## 2. Etsy: the best chance of a first sale

Buyers already search there for star maps.

1. **Read Etsy's current seller policy first.** Many shops deliver editable designs through a link in a PDF, but Etsy restricts links that take buyers elsewhere to _pay_. Your PDF must only deliver what was bought. If you are unsure, ask Etsy support. Check that Etsy can pay out in your country too.
2. Run `node tools/make-buyer-pdf.cjs`. It makes `listing/buyer-download.pdf` with a random unlock code and prints that code.
3. In Cloudflare, open the Pages project, then **Settings > Variables**. Add `UNLOCK_CODES` with that code, and redeploy. Separate several codes with commas.
4. Open the PDF, click its button, and check that the studio unlocks.
5. Create an instant-download listing at $9 with the five pictures in `listing/`, the PDF, and the text below. Turn on automatic renewal.

Every Etsy buyer gets the same code, so it may leak one day. If it does, make a new PDF, put the new code first, and keep the old one for a few months so that past buyers are not locked out.

**Title**

> Custom Star Map Digital Download, Anniversary Gift, Night Sky by Date Poster, Met Married Born Print, Design It Yourself

**Description**

> Design your own star map and download it in minutes. Enter a date, a time, and a city to see the real night sky above that place.
>
> THREE NIGHTS ON ONE POSTER: the night you met, the night you married, the night your child was born. Each has its own real sky.
>
> WHAT YOU GET
> • A PDF with a link and key to the design tool
> • Four designs and six colours
> • 11 print sizes, 8×10 to 24×36 in, including A4, A3, and A2, plus phone wallpaper
> • Unlimited posters for yourself and for gifts
>
> HOW IT WORKS
>
> 1. Download the PDF from Etsy
> 2. Open the link and enter your details
> 3. Download your poster and print it at home or at a print shop
>
> This is a digital product. Nothing is posted to you. You make the design yourself in your web browser.

**Tags** (13): custom star map, night sky print, anniversary gift, star map poster, met married born, digital download, wedding gift, birth star map, constellation map, printable wall art, gift for her, new baby gift, paper anniversary

If you use AI-made pictures or text in a listing, follow Etsy's disclosure rules.

## 3. Gumroad: to sell on your own site

1. Create an account and check that it pays out to your country and bank.
2. Create a digital product, "Star map print pack", at $9. Turn on **Generate a unique license key per sale**. Reuse the listing pictures and description.
3. As the product content, write: _Copy your key, go to https://constellation.eshita.dev/star-map, open "I have a key", and paste it in._
4. In Cloudflare, add the variable `GUMROAD_PRODUCT_ID` (shown beside the license key setting) and redeploy.
5. In `frontend/config.js`, set `checkoutUrl` to the product link and check that `price` matches.
6. Make a test purchase and unlock with the key it gives you.

Gumroad also has its own marketplace, Discover. Fill in the category and tags to be eligible. It is reported to take 30% of those sales.

## 4. Google: slow, free, and automatic

1. Add the site to [Google Search Console](https://search.google.com/search-console) and submit `https://constellation.eshita.dev/sitemap.xml`. This takes about ten minutes and matters: the site did not appear in a search for its own address when this was written.
2. That is all. The studio, the anniversary and birth pages, and the print size guide are written for things people search for.
3. After three months, look at the Search Console queries once. If one page is getting shown, that is the topic to expand. Do not add hundreds of near-identical name or date pages; Google treats those as spam.

Free posters carry "Make yours at constellation.eshita.dev", so each one that gets shared does a little advertising for you.

## What a sale is worth

Estimates from third-party reports for a US seller. Check each shop's own fee page.

| $9 sale | Reported fees                                        | You keep about |
| ------- | ---------------------------------------------------- | -------------- |
| Etsy    | $0.20 + 6.5% + 3% + $0.25 (15% more if from its ads) | $7.70          |
| Gumroad | 10% + $0.50, plus 2.9% + $0.30 card processing       | $7.05          |

So 10 sales a month is about $70 to $77. Gumroad is also reported to hold money until a minimum payout, so early sales may wait.

## Good to know

- **Before selling,** print one poster yourself. A real photo of it on a wall will probably help the listing more than any other change.
- **The lock is light.** Posters are drawn in the browser, so a skilled person could get around it. That is a fair trade for having no accounts and no uploads.
- **Refunds:** a refunded Gumroad key stops unlocking new browsers. An Etsy code cannot be switched off for one person.
- **Contact:** visitors can only reach you through public GitHub issues. A private email address on the Contact page would build trust.
- **Taxes** on what you earn are yours to report.
- The Terms and Privacy pages describe this setup, but a lawyer has not reviewed them.
