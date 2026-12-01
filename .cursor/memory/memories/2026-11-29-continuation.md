# 2026-11-29

## Supabase keepalive

One daily `select 1` is scheduled from `.github/workflows/supabase-keepalive.yml` at 18:23 UTC. The connection string stays in the GitHub Actions secret and is not in the repository. Manual run `46231903133` logged `keepalive ok`. A Vercel scheduled request was not used because Vercel Authentication covers every deployment. Publishing stayed off and the worker was not started.

## Dashboard pages

Side-panel choices are real pages, so selecting a topic, idea, draft, channel, or saved detail changes the page. Visibility asks which saved detail to compare and what a public page shows. Short help tips sit on the controls that still need a sentence. The staff dashboard header is the text MCG Property, with no logo image. It uses one page per function: Today, Content, Approvals, Enquiries, Reviews, Visibility, and Performance. Content has Pillars, Ideas, and Drafts. Performance has Figures and Report. Today has Profile and Channels. List pages use a side panel and a detail card. Forms still post to the existing actions and return to the page that owns them. Dashboard, inbox, community, and metrics tests passed, 24 of 24. `tsc --noEmit` exit 0. A local preview was checked on desktop and at a phone width. The Vercel site was not redeployed. Publishing stayed off and the worker was not started.

## Image generation on each Generate

Generate sends a new square still prompt to the marketing profile image model `x-ai/grok-imagine-image-2.0` through Hermes. One check returned a JPEG from that model. The still is a generic black-and-white scene, not a listing photograph. If the image call fails, the page says no new still was generated. Publishing stayed off and the worker was not started.

## Content generator and WhatsApp approvals

Content is one page. A topic dropdown covers the six pillars, Generate writes a caption from that topic and its sample draft, and Publish to Facebook and Instagram stays disabled. A graphic is the existing sample image or a square made from the words. Community campaigns stays text so it does not invent an event. The model is asked only when the Node dashboard on this Mac handles the request. If it cannot be reached, or the caption includes a price, sale, inspection, review, or statistic, the sample draft is kept. The static preview shows the sample only.

Approvals lists recent Hermes WhatsApp requests when that same Mac dashboard loads the page. A reply typed on the page is recorded against the latest draft and is not sent to a customer or posted back into WhatsApp. A reply typed in WhatsApp is read the next time the page loads. Vercel cannot make this connection. The local dashboard was not started, because opening it can deliver unsent enquiry notices. Publishing stayed off and the worker was not started. The change is not deployed.

## Business Profile API form

The first refusal matched the allowlisted-project question being answered Yes. The project is not allowlisted, so that answer is No. The form was then submitted and opened a support case with a 7–10 business day review. Do not submit another application while that case is open. Do not build the Google client until access is approved. The Cloud project may belong to a different Google account from `support@mcgproperty.com.au`. Access is attached to the project number.

## Approvals on the deployed page

Hermes posts a request to `/approvals/inbox` and reads the decision from the same address. The request is stored in `approval_request`, so it does not depend on the Mac staying on. The page shows the request and saves Y, N, or replacement words. That save does not publish and does not message a customer. `APPROVAL_BRIDGE_SECRET` is the shared bearer token and is not written into the page. Dashboard tests passed, 12 of 12. `tsc --noEmit` exit 0. The migration was not applied and the site was not deployed. Vercel Authentication still answers anonymous calls with a login redirect until Protection Bypass for Automation is configured. Publishing stayed off and the worker was not started.

## Approvals migration and production deploy

Migration `20261129070400` is applied on `mcg-marketing-engine`. Local and remote migration history match for all three versions. Production deployment `dpl_3G4GUkTjJjKJ5Xs4JSkr29nVwKAw` is Ready. Its aliases are `https://marketing-engine-bice-gamma.vercel.app` and `https://marketing-engine-cam-douglas-projects.vercel.app`. `APPROVAL_BRIDGE_SECRET` is present on Vercel Production and set on the Hermes `marketingprojectlead` profile. That profile has no protection-bypass variable. An anonymous request to `/approvals/inbox` returns a Vercel login redirect. The upload is not committed. Publishing stayed off and the worker was not started. `www.mcgproperty.com.au` stays on Limecube. Its DNS is at Cheaper Domains. The `/marketing` page cannot run this app.

## WhatsApp chat on the approvals page

The page did not read WhatsApp. It only showed requests Hermes had submitted, and the existing chat had not been submitted. Migration `20261130001838` adds `approval_chat`. Production deployment `dpl_AKM3kXMSiTFRqGMPoFY7G84hCKQS` is Ready on the same aliases. Four stored WhatsApp lines are in the inbox. Publishing stayed off and the worker was not started. The change is not committed.

## Page replies to WhatsApp

Saving a reply on the approvals page stores it and does not send it. A root cron on the Hermes machine runs `scripts/forward-page-replies.py` each minute and sends new page replies with `hermes -p marketingprojectlead send --to whatsapp`. The one saved reply was forwarded with exit 0. A later run answers the page reply in the same WhatsApp chat. The ping received a short reply, send exit 0. Publishing stayed off and the worker was not started.
