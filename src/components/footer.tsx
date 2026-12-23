import Link from "next/link"

import { CONTACTS, LOCATION, NAV, SITE, SOCIALS } from "@/content/site"
import { CurrentYear } from "@/components/current-year"
import { Pending } from "@/components/pending"
import { cn, SHELL } from "@/lib/utils"

export const SOCIAL_LINKS = [
  { label: "Email", href: `mailto:${SITE.email}` },
  { label: "Instagram", href: SOCIALS.instagram },
  { label: "LinkedIn", href: SOCIALS.linkedin },
  { label: "Facebook", href: SOCIALS.facebook },
  { label: "YouTube", href: SOCIALS.youtube },
]

/** Brief p.12: Contact Us as the page footer, on every page. */
export function Footer() {
  return (
    <footer id="contact" className="ink relative z-1">
      <div className={cn(SHELL, "pb-8 pt-24 lg:pt-36")}>
        <p className="t-1 max-w-[12ch]">Let’s build what’s next.</p>
        <a href={`mailto:${SITE.email}`} className="link wide mt-10 inline-block max-w-full text-[clamp(1.1rem,2.2vw,2.2rem)] font-semibold leading-tight tracking-[-0.02em] [overflow-wrap:anywhere]">
          {SITE.email}
        </a>

        <div className="mt-20 grid gap-x-10 gap-y-14 border-t border-border pt-10 md:grid-cols-2 lg:mt-28 lg:grid-cols-12">
          <div className="lg:col-span-3">
            <h2 className="t-3">Contact us</h2>
            <ul className="mt-5 flex flex-col gap-5">
              {CONTACTS.map((c) => (
                <li key={c.role}>
                  <p className="text-muted-foreground">{c.role}</p>
                  <p className="font-semibold">{c.name ?? <Pending what="Name" />}</p>
                  {c.phone ? <a href={`tel:${c.phone.replace(/\s/g, "")}`} className="link link-quiet">{c.phone}</a> : <Pending what="Phone" className="mt-1.5" />}
                </li>
              ))}
            </ul>
          </div>

          <nav aria-label="Footer" className="lg:col-span-2">
            <h2 className="t-3">Pages</h2>
            <ul className="mt-5 flex flex-col gap-2">
              <li><Link href="/" className="link link-quiet">Home</Link></li>
              {NAV.filter((n) => !n.to.startsWith("#")).map((n) => (
                <li key={n.to}><Link href={n.to} className="link link-quiet">{n.label}</Link></li>
              ))}
            </ul>
          </nav>

          <div className="lg:col-span-2">
            <h2 className="t-3">Follow</h2>
            <ul className="mt-5 flex flex-col gap-2">
              {SOCIAL_LINKS.slice(1).map((s) => (
                <li key={s.label}><a href={s.href} target="_blank" rel="noreferrer" className="link link-quiet">{s.label}</a></li>
              ))}
            </ul>
          </div>

          <div className="min-w-0 lg:col-span-5">
            <h2 className="t-3">Find us</h2>
            <div className="mt-5 overflow-hidden rounded-card">
              <iframe
                title={`Map: ${LOCATION.label}`}
                src={LOCATION.mapEmbed}
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                className="h-64 w-full border-0 grayscale invert-[0.91]"
              />
            </div>
            <a href={LOCATION.mapLink} target="_blank" rel="noreferrer" className="link link-quiet mt-4 inline text-muted-foreground">{LOCATION.label}</a>
          </div>
        </div>

        <div className="t-small mt-20 flex flex-wrap justify-between gap-x-10 gap-y-2 text-muted-foreground">
          <span>© <CurrentYear /> {SITE.name}, {SITE.collegeShort}</span>
          <a href={SOCIALS.college} target="_blank" rel="noreferrer" className="link link-quiet">Team page on sctce.ac.in</a>
        </div>
      </div>
    </footer>
  )
}
