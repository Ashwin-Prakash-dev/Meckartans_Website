"use client"

import Link from "next/link"

import { Backdrop } from "@/components/backdrop"
import { kart } from "@/content/art/kart"
import { Container, Roll } from "@/components/ui"

export default function NotFound() {
  return (
    <>
      <Backdrop art={kart} place="left-1/2 top-[58%] aspect-[512/690] h-[min(60svh,112vw)] -translate-x-1/2 -translate-y-[30%] rotate-[-32deg] md:left-[70%] md:top-[46%] md:h-[96svh] md:-translate-y-1/2" />
      <section className="sheet h-svh min-h-[38rem]">
        <Container className="flex h-full flex-col items-start pb-10 pt-28 md:justify-end md:pb-16 md:pt-0">
          <h1 className="t-1 max-w-[7ch]">Off the track</h1>
          <p className="t-lead mt-6 max-w-[36ch]">There is no page at this address.</p>
          <Link href="/" className="btn btn-red roll-on mt-8"><Roll>Back to the pits</Roll></Link>
        </Container>
      </section>
    </>
  )
}
