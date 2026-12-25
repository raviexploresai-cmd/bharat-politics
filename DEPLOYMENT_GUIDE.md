# Putting the site online

The site is a folder of finished files. Any web host can serve it. This guide uses **Cloudflare Pages on the Free plan**, which costs nothing and needs no card.

> **Status:** the site has not been deployed. The last step needs the owner of the Cloudflare and GitHub accounts to sign in, which nobody else can do. Everything else is ready.

## First deployment, about ten minutes

You need a free Cloudflare account ([sign up](https://dash.cloudflare.com/sign-up)) and the GitHub account that owns the repository.

1. Sign in to the [Cloudflare dashboard](https://dash.cloudflare.com/) and open [**Workers & Pages**](https://dash.cloudflare.com/?to=/:account/workers-and-pages).
2. Select **Create application**. If you do not see that button, the page is already the right one: an account without projects opens on it. Scroll to the bottom and follow the link to **Pages**, which is labelled "Get started" or "Continue to Pages". If you cannot find it, use [the other way](#the-other-way-a-worker) below, which is just as good and also free.
3. Choose **Import an existing Git repository**, then **GitHub**, and sign in to GitHub. When GitHub asks which repositories Cloudflare may see, choose **Only select repositories** and pick `bharat-politics`.
4. Select the repository and then **Begin setup**. Enter:

   | Field | Value |
   |---|---|
   | Project name | `bharat-politics` |
   | Production branch | `main` |
   | Framework preset | `Astro` |
   | Build command | `npm run build` |
   | Build output directory | `dist` |
   | Root directory | leave empty |
   | Environment variables | none needed (see below) |

5. Select **Save and Deploy**. The build takes a few minutes.
6. When it is finished, open the address that Cloudflare shows. It is `https://bharat-politics.pages.dev` if the name was free.

**If the address is different**, because somebody else has the name or you chose another, tell the site its address. Open the project, then **Settings → Variables and Secrets**, and add for Production:

| Name | Value |
|---|---|
| `SITE_URL` | the full address, such as `https://bharat-politics-abc.pages.dev` |

It takes effect at the next deployment, so open **Deployments** and run the last one again from its menu of three dots. The address is used in the sitemap, in the canonical link of each page and in previews on social media.

## The other way: a Worker

Cloudflare now offers new accounts a **Worker** first. It serves the same files at no cost: requests to static files are [free and unlimited](https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/). The repository has the settings for it in `wrangler.jsonc`, so either way works. Do one of the two, not both.

1. In **Workers & Pages**, choose to import an existing Git repository, sign in to **GitHub**, choose **Only select repositories** and pick `bharat-politics`.
2. Keep the project name `bharat-politics`. The build command is `npm run build` and the deploy command `npx wrangler deploy`.
3. Select **Deploy** and wait a few minutes. The address ends in `.workers.dev`.
4. Because that address is not the one the site expects, add a build variable `SITE_URL` with the full address, and deploy once more.

## Check it once

* Open the home page, one State, one general election with its map, and the atlas.
* Search for `Netaji` and for `Thiruvananthapuram`.
* Open an address that does not exist, such as `/abc/`. The site's own "Page not found" should appear.
* Open `/sitemap-index.xml` and see that it shows your address.
* Try it on a phone.

From a computer with the repository, the same checks can be run against the live site:

```sh
CHROME_PATH=/path/to/chrome BASE_URL=https://bharat-politics.pages.dev npm run test:browser
```

To be found by search engines sooner, add the address in [Google Search Console](https://search.google.com/search-console) and [Bing Webmaster Tools](https://www.bing.com/webmasters) and submit the sitemap. Both are free.

## Afterwards

* **Every push to `main` publishes the site again.** Pushes to other branches get their own preview address, which search engines are told to ignore.
* **To go back to an earlier version:** open **Deployments**, find the version in **All deployments**, open its menu of three dots and choose **Rollback to this deployment**.
* **Your own domain** is optional and is the only thing that would cost money, paid to a domain seller. Add it under **Custom domains** and set `SITE_URL` to it.

## Settings in the repository

| File | What it does |
|---|---|
| `.node-version` | Node.js 22.23.4, which Cloudflare already has installed and Astro needs at least |
| `wrangler.jsonc` | Settings for a Cloudflare Worker, if you choose that way. Cloudflare Pages skips the file and says so in its log |
| `public/_headers` | Security headers, caching times, and "do not index" for preview addresses |
| `public/_redirects` | Ten short or old addresses that lead to the right page |
| `src/pages/404.astro` | The "Page not found" page |
| `astro.config.mjs` | The address of the site and the sitemap |

| Variable | Default | Use |
|---|---|---|
| `SITE_URL` | `https://bharat-politics.pages.dev` | The public address |
| `PUBLIC_REPO_URL` | The GitHub repository | Where readers report mistakes. Set it to an empty value to leave the links out |

The security policy lets the site load only its own files. **Cloudflare Web Analytics** loads its script from another address, so it does not work while the policy is in force: leave it off. The site has no analytics, no cookies and no outside requests, and needs no consent banner.

## Limits of the Free plan

Read from Cloudflare's [limits page](https://developers.cloudflare.com/pages/platform/limits/) on 25 December 2026.

| | Limit | This site |
|---|---|---|
| Files | 20,000 | about 6,800 |
| Largest file | 25 MiB | about 1 MB |
| Builds in a month | 500 | one for each push |
| Time of a build | 20 minutes | about 15 seconds where it was tested, plus installing packages |
| Visitors and traffic | no limit on static files | |
| Header rules | 100 | 6 |
| Redirects | 2,000 fixed and 100 with patterns | 9 and 1 |

## Without connecting GitHub

You can send a finished build from a computer. The dashboard's drag-and-drop accepts only 1,000 files, so use Cloudflare's command line tool:

```sh
npm ci
npm run build
npx wrangler login
npx wrangler pages project create bharat-politics --production-branch main
npx wrangler pages deploy dist --project-name bharat-politics
```

A project made this way cannot be connected to GitHub later. You would have to create a new one.

## If something goes wrong

| What you see | What to do |
|---|---|
| The build stops with "Citation of an unknown source" or a message about front matter | An article has a mistake. The message names the file |
| The build stops with "Node.js … is not supported" | Remove any `NODE_VERSION` variable in the project's settings, so that `.node-version` is used |
| The page has no style, or maps do not load | Check that the output directory is `dist` and that nothing outside the site rewrites the pages |
| Search finds titles but no text inside pages | Search needs the index that `npm run build` makes. The build command must not be `astro build` alone |
| Maps or explorers stay empty | Open the browser's console. A blocked request means that something was switched on that the security policy does not allow |

Cloudflare may rename its buttons. Its own guides are [connect a Git repository](https://developers.cloudflare.com/pages/get-started/git-integration/) and [direct upload](https://developers.cloudflare.com/pages/get-started/direct-upload/).

## Other hosts

`dist/` works on Netlify and on any web server that serves `index.html` for a folder and `404.html` for a missing page. Netlify reads `_headers` and `_redirects` as well. GitHub Pages ignores both files and would need the site at the root of a domain, because links start with `/`.
