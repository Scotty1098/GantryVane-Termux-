# GANTRYVANE Google Sites build guide

This guide turns the approved public landing-page copy into a Google Sites site. Google Sites itself must be created and published from the founder's Google account; repository automation cannot create or publish a Site in that account.

## Site identity
- Site name: GANTRYVANE
- Site purpose: Public introduction to GANTRY Personal AI
- Primary audience: People evaluating the Personal AI app
- Primary call to action: Open GANTRY Personal AI
- Visual direction: Deep navy/space background, electric blue accents, clean typography, restrained futuristic styling
- Public/private boundary: Personal AI is public-facing. GANTRY AI World is described only as a separate product under development. Do not expose private dashboards, internal APIs, worker endpoints, tokens, or restricted workspace information.

## Recommended page structure

### Home
Hero title: **Meet your personal AI. Make more possible.**

Intro: GANTRY Personal AI is being built as a practical AI companion for everyday questions, research, writing, planning, and creative and technical work.

Buttons:
- Open GANTRY Personal AI — https://gantrypersonalai.com/
- Learn about the platform — link to the About page

Add the public landing page embed:
1. In Google Sites, choose Insert → Embed → By URL.
2. Paste the deployed Apps Script web-app URL ending in ?view=home.
3. Resize the embed to full page width and enough height to avoid nested scrolling.
4. If Google Sites blocks the embed, use the content sections below as native Google Sites text and image blocks instead.

### Personal AI
Explain the assistant's current public purpose: everyday assistance, research, writing, translation, planning, and technical development. Only describe features that are actually available in the released app as available. Label unreleased features as planned or in development.

Primary button: https://gantrypersonalai.com/

### How it works
Use four feature cards:
- Assist — explanations, organization, and next steps.
- Research — structure research and compare information.
- Create — draft, edit, translate, and plan.
- Develop — software planning, code review, and debugging support.

### Responsible development
State that integrations and capabilities are released only after testing. Do not imply that external AI providers are connected unless the deployed service has been verified to use them.

### GANTRY AI World
Use a short, clearly marked development note:
> GANTRY AI World is a separate product under development. Its target architecture includes persistent world shards, simulation services, AI-agent compute pools, and durable world-state infrastructure. It is not being offered as a public playable service from this website.

Do not publish internal access links or imply that the world already supports unbenchmarked population, player, or compute scale.

### Contact
Add only a contact address or form that the owner has verified and wants public. Do not invent an email address.

## Footer
GANTRYVANE · Independent product development. Features and integrations are released only after testing.

## Publish checklist
- Confirm the public app URL opens and the sign-in flow works.
- Verify every button and navigation link on mobile and desktop.
- Confirm no secret, PIN, token, internal dashboard, or private spreadsheet is embedded.
- Confirm the public copy does not claim unverified provider integrations or live AI World availability.
- Preview the site at phone width.
- Publish using Google Sites → Publish, then set the intended public audience and copy the published URL.
- Reopen the published URL in a signed-out/private browser session to verify public access.

## Deployment boundary
The Apps Script source and this guide are repository artifacts only. They do not create a Google Site, authorize Google services, deploy the Apps Script web app, or publish a public URL. Those actions require the founder's Google account session.