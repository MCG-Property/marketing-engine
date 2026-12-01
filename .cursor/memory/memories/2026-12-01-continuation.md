# 2026-12-01

## Dashboard hostname

Cam added a CNAME for `marketing` at Cheaper Domains, pointing at the project DNS target. `marketing.mcgproperty.com.au` is attached to the Vercel project and verified. The hostname serves the production dashboard. The unused `engine` hostname was removed from the project. The apex, www, mail, and nameservers were not changed. Publishing stayed off.

## Page password

The public dashboard asks for a password before Today, Content, Approvals, and the other staff pages. The password is stored on Vercel as `DASHBOARD_PASSWORD` and is not in the repo. A wrong password stays on the lock page. The approval connection Hermes already uses is unchanged. Production deployment `dpl_DDu4nPRcEjgvARivXLPoSKahocC4` is Ready. Vercel Authentication stays off. Publishing stayed off.

## Repository

The deployed staff dashboard, approval bridge, chat, media, and page lock were committed on `main`. Publishing stayed off. The worker was not started.
