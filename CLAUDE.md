# bianca-sale

GitHub Pages site for Bianca's Moving Sale (https://biajpg.behold.digital/). Pushing to `main` puts it live.

It is a copy of the claude.ai sale page (artifact `d19c6a8b-8ea7-45ee-8493-63ab2dfd13be`). Whenever one is updated, update the other in the same go.

To change prices or status:

1. Write `changes.json` outside the repo, for example `{"price":{"egg":62},"sold":["rabbitr1"],"gone":["sonyf5000"],"remove":["upliftdesk"],"note":"Dec 30 prices"}`.
2. Run `node tools/update.mjs changes.json > edits.json`. It updates the items, takes the PayPal button off anything whose price changed, adds a changelog entry, and rebuilds the search data, no-script list, counts and sitemap.
3. Send the same `edits.json` (old_text/new_text pairs) to the claude.ai page, then commit and push.

New items: add them to `ITEMS` in `index.html`, put photos in `img/`, then run `node tools/update.mjs`. It stops if a photo is missing or an id is used twice.

`og.png` is the share image and shows prices. It is not rebuilt by the script.
