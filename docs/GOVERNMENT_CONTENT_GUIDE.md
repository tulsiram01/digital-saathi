# Government content guide

Digital Saathi is **not** a government portal. It helps people find the official portal and prepare.
Everything on a government service page must come from an official government source.

## Rules
1. **Official sources only.** Ministry, department or agency websites (`gov.in`, `nic.in`). No news sites, blogs, YouTube, agents or social media.
2. **Record the source.** Every service needs: official website link, source name (for example the department), source page link, all checked by a person.
3. **Do not invent.** Copy eligibility and steps from the source. If the source does not state something, leave the field empty; the public page then says "Not recorded here. Please check the official website."
4. **No deadlines or fees in free text** unless the source states them, and then say "as stated on the source on <date>". Dates change; prefer pointing to the official page.
5. **Documents** are a checklist of items the source lists, in Hindi and English.
6. **Verify, then approve.** Approving records today's date as the *last verified* date and your account as verifier. Approve only after comparing the entry with the live source.
7. **Edits reset review.** Saving a change to an approved or published service returns it to draft and removes it from the public site until re-approved.
8. **Re-verify regularly.** Open published services at least every six months, compare with the source, and unpublish anything you cannot confirm.

## Workflow
| From | To | Who |
|---|---|---|
| draft | in review | moderator or admin (needs official link, source name, source link) |
| in review | draft (withdraw) | moderator or admin |
| in review | approved | admin |
| approved | published, or back to draft | admin |
| published | draft (unpublish), archived | admin |
| draft, in review | archived | admin |
| archived | draft (restore) | admin |

Every change is stored with who, when and an optional note (review history). Only drafts and archived
services can be deleted, and only by an admin.

## Hindi
Write Hindi yourself or have it checked by a fluent reader. Do not paste machine translation into
eligibility or steps without review; both language fields are required for the name and for each document.

## Official domains
The database accepts `https://` links on `gov.in` and `nic.in` only. Some genuine government portals use other
domains. Adding one is a deliberate change to `private.is_official_url()` plus `src/features/govservices/logic.ts`, reviewed by the owner.
