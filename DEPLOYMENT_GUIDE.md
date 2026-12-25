# How the site is hosted

**Address:** https://bharat-politics.bharat-equity-intelligence.workers.dev/

The site has been online since 25 December 2026. It runs on **Cloudflare's Free plan** as a Worker that does nothing but serve finished files. It costs nothing, and requests to static files are [free and unlimited](https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/).

## How a change gets online

1. A change is pushed to the branch `main` of the GitHub repository.
2. Cloudflare copies the repository, runs `npm run build` and then `npx wrangler deploy`.
3. A minute or so later the change is on the site.

Nobody has to do anything in between. Each commit on GitHub shows a green tick when it is online, or a red cross when the build failed. After a failed build the site stays as it was. The reason is in Cloudflare's log: [**Workers & Pages**](https://dash.cloudflare.com/?to=/:account/workers-and-pages) → `bharat-politics` → **Deployments** → the failed build.

Before pushing, run `npm run build` and `npm run validate` on a fresh copy of the repository. That finds nearly everything that could stop the build on Cloudflare.

## Going back to an earlier version

In the Cloudflare dashboard open **Workers & Pages** → `bharat-politics` → **Deployments**, find the version, open its menu of three dots and choose **Rollback**. The [last 100 versions](https://developers.cloudflare.com/workers/configuration/versions-and-deployments/rollbacks/) can be brought back, unless Cloudflare has deleted one because it was more than 30 days old. The next push to `main` publishes the newest state again, so correct the mistake in the repository as well.

## Changing the address

The address is made of the name of the Worker (`bharat-politics`) and the account's own part (`bharat-equity-intelligence.workers.dev`).

* **The account's part** can be changed in the dashboard: open **Workers & Pages** and select **Change** next to "Your subdomain". It is part of the address of every Worker in the account.
* **Your own domain** is the only thing that would cost money, paid to a domain seller. Add it to the Worker under **Settings → Domains & Routes**.

Either way, tell the site its new address, because it is written into the sitemap, the canonical link of each page and the previews on social media. Set the variable `SITE_URL` in the Worker's build settings, or change the default in `astro.config.mjs`, and publish again.

## Checking the live site

* Open the home page, one State, one general election with its map, and the atlas.
* Search for `Netaji` and for `Thiruvananthapuram`.
* Open an address that does not exist, such as `/abc/`. The site's own "Page not found" should appear.
* Open `/sitemap-index.xml` and see that it shows the right address.

From a computer with the repository, the browser tests can be run against the live site:

```sh
CHROME_PATH=/path/to/chrome BASE_URL=https://bharat-politics.bharat-equity-intelligence.workers.dev npm run test:browser
```

To be found by search engines sooner, add the address in [Google Search Console](https://search.google.com/search-console) and [Bing Webmaster Tools](https://www.bing.com/webmasters) and submit the sitemap. Both are free.

## Settings in the repository

| File | What it does |
|---|---|
| `wrangler.jsonc` | The Worker's name, the folder it serves (`dist`) and the 404 page. The name must stay the same as in the dashboard |
| `.node-version` | Node.js 22.23.4, the oldest version that the site can be built with |
| `public/_headers` | Security headers and caching times |
| `public/_redirects` | Ten short or old addresses that lead to the right page |
| `src/pages/404.astro` | The "Page not found" page |
| `astro.config.mjs` | The address of the site and the sitemap |

| Variable | Default | Use |
|---|---|---|
| `SITE_URL` | The address above | The public address |
| `PUBLIC_REPO_URL` | The GitHub repository | Where readers report mistakes. Set it to an empty value to leave the links out |

The security policy lets the site load only its own files. **Cloudflare Web Analytics** loads its script from another address, so it does not work while the policy is in force: leave it off. The site has no analytics, no cookies and no outside requests, and needs no consent banner.

## Limits of the Free plan

Read from Cloudflare's pages on [builds](https://developers.cloudflare.com/workers/ci-cd/builds/limits-and-pricing/) and [static files](https://developers.cloudflare.com/workers/platform/limits/) on 25 December 2026.

| | Limit | This site |
|---|---|---|
| Files | 20,000 | about 6,800 |
| Largest file | 25 MiB | about 1 MB |
| Build time in a month | 3,000 minutes | about one minute for each push |
| Time of one build | 20 minutes | about one minute |
| Visitors and traffic | no limit on static files | |
| Header rules | 100 | 6 |
| Redirects | 2,000 fixed and 100 with patterns | 9 and 1 |

## If something goes wrong

| What you see | What to do |
|---|---|
| The build stops with "Citation of an unknown source" or a message about front matter | An article has a mistake. The message names the file |
| The build stops with "Node.js … is not supported" | Remove any `NODE_VERSION` variable in the project's settings, so that `.node-version` is used |
| The deployment stops with a message about the Worker's name | The name in `wrangler.jsonc` and the name in the dashboard differ. Make them the same |
| The page has no style, or maps do not load | Check that `wrangler.jsonc` points to `./dist` and that nothing outside the site rewrites the pages |
| Search finds titles but no text inside pages | Search needs the index that `npm run build` makes. The build command must not be `astro build` alone |
| Maps or explorers stay empty | Open the browser's console. A blocked request means that something was switched on that the security policy does not allow |

## Setting it up again, or in another account

You need a free [Cloudflare account](https://dash.cloudflare.com/sign-up) and a GitHub account with a copy of the repository.

1. Sign in to the Cloudflare dashboard and open **Workers & Pages**.
2. Choose to import an existing Git repository, sign in to **GitHub**, choose **Only select repositories** and pick the repository.
3. Keep the project name `bharat-politics`. The build command is `npm run build` and the deploy command `npx wrangler deploy`.
4. Select **Deploy** and wait a few minutes. Then set `SITE_URL` to the address that Cloudflare shows, as described under "Changing the address".

**Without GitHub,** a computer with Node.js can send the files itself:

```sh
npm ci
npm run build
npx wrangler login
npx wrangler deploy
```

## Other hosts

`dist/` works on any web server that serves `index.html` for a folder and `404.html` for a missing page. **Cloudflare Pages** and Netlify read `_headers` and `_redirects` as well. Both need only the build command `npm run build` and the output folder `dist`. GitHub Pages ignores the two files and would need the site at the root of a domain, because links start with `/`.
