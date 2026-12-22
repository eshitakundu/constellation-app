# Selling the print pack

The site can sell one product: a **print pack**, a licence key that unlocks large poster files without the site credit. Posters are drawn in the buyer's browser, so there is nothing to make, post, or store. Until you finish the steps below, visitors see no paid option.

## Turn it on (about 20 minutes, plus Gumroad's own checks)

1. Create a [Gumroad](https://gumroad.com) account and complete its payout settings. **Check first that it can pay out to your country and bank.** Gumroad handles the checkout, receipts, and sales tax. Check its current fee too; it was reported as 10% + $0.50 per sale when this was written, which would leave about $5.80 of $7.
2. Create a digital product called "Star poster print pack", priced at $7.
   - Turn on **Generate a unique license key per sale**.
   - Upload one of your own sample posters as the cover.
   - As the product content, write: _Copy your licence key, go to https://constellation.eshita.dev/poster, open "I have a licence key", and paste it in._
   - Say clearly that it is a digital file and that nothing is posted.
3. Find the **product ID**, shown on the product page near the license key setting. In Cloudflare, open the Pages project, then **Settings > Variables**, and add `GUMROAD_PRODUCT_ID` for Production. Redeploy.
4. In `frontend/config.js`, set `checkoutUrl` to your product link and make sure `price` matches. Commit and deploy.
5. Buy it once yourself (Gumroad lets you test your own product). Paste the key into the studio and download every size. Order one real print before you promote it.

To stop selling, empty `checkoutUrl`. People who already bought it on that browser keep access.

## What to expect

Income depends on visitors. These rows are arithmetic, not a forecast, using $5.80 per sale:

| Visitors a month | If 0.5% buy | If 1% buy |
| ---------------- | ----------- | --------- |
| 500              | $15         | $29       |
| 5,000            | $145        | $290      |
| 50,000           | $1,450      | $2,900    |

The selling runs itself. Getting visitors does not, at least to begin with.

## Getting visitors

1. **Short videos.** Make a result, choose **Save video**, and post it to TikTok, Reels, and Shorts. Use names people search for: famous couples from fiction, common name pairs, names from comments. Replies asking "do ours" are your next videos.
2. **Pinterest.** Pin the posters, each linking to its matching gift page. People go there looking for gifts, and pins last much longer than social posts.
3. **Google.** Submit `sitemap.xml` in Search Console. After a month, see which searches show your gift pages, then write another page for a real gap. Do not mass-produce near-identical pages; Google treats that as spam.
4. **Etsy, as a second shop.** Sell posters you make to order with your own print pack. Say plainly that the pattern comes from names and is not a real star map.
5. **Dates.** Start posting 3 to 4 weeks before Valentine's Day, Mother's Day, and graduation season.

## What to change, and when

- Many visitors, few checkout clicks: improve the sample posters or the poster page.
- Many checkout clicks, few sales: improve the Gumroad page, or try $5.
- Steady sales: try $9. Comparable digital star maps were listed at roughly $5 to $20.

Leave ads until you have steady traffic. They pay little on a small site, slow it down, and pull people away from the poster. Ad scripts can also read the names in shared links, which would break the promise in the privacy notice.

## Good to know

- **The lock is light.** Posters are drawn in the browser, so a skilled person could get around the key. That is normal for a tool at this price, and avoids accounts and uploading names.
- **Refunds** made in Gumroad stop the key from unlocking new browsers. A browser that is already unlocked stays unlocked.
- **Taxes on your income** are yours to report. The rules depend on where you live.
- **Read the Terms and Privacy pages** before selling. They describe this setup, but a lawyer has not reviewed them.
