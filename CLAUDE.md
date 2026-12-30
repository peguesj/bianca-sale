# bianca-sale

GitHub Pages site for Bianca's Moving Sale (https://biajpg.behold.digital/). Pushing to `main` puts it live.

It is a copy of the claude.ai sale page (artifact `d19c6a8b-8ea7-45ee-8493-63ab2dfd13be`). Whenever one is updated, update the other in the same go.

To change prices or status:

1. Write `changes.json` outside the repo, for example `{"price":{"egg":62},"sold":["rabbitr1"],"gone":["sonyf5000"],"remove":["upliftdesk"],"note":"Dec 30 prices"}`.
2. Run `node tools/update.mjs changes.json > edits.json`. It updates the items, takes the PayPal button off anything whose price changed, adds a changelog entry, and rebuilds the search data, no-script list, counts and sitemap.
3. Send the same `edits.json` (old_text/new_text pairs) to the claude.ai page, then commit and push.

Items marked sold on the claude.ai page: owners and editors can mark items there, which saves to its database, not to `ITEMS`. This site has no database, so those marks have to be carried over:

1. List the `marks` collection of the artifact (`db_list`). `s` is `sold` or `available`.
2. For each one, read `owner/<id>`: `cnt` true goes under `sold` in `changes.json`, `cnt` false under `gone`. For `s: "available"`, set the item's status back by hand.
3. Run steps 2 and 3 above, then delete the carried-over `marks` records. Keep the `owner` records: they hold the amounts, are private, and must never be copied into this repo.

New items: add them to `ITEMS` in `index.html`, put photos in `img/`, then run `node tools/update.mjs`. It stops if a photo is missing or an id is used twice.

`og.png` is the share image and shows prices. It is not rebuilt by the script.
