"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ComponentProps } from "react";
import { navTypes } from "@/components/Transitions";

// A link to another page of the site that slides the right way: forward going
// deeper or along, back going up or to an earlier sibling (navTypes). Use it for
// every internal link, so no page change goes without its transition.
export default function PageLink({
  href,
  ...props
}: Omit<ComponentProps<typeof Link>, "href" | "transitionTypes"> & { href: string }) {
  const pathname = usePathname();
  return <Link href={href} transitionTypes={navTypes(pathname, href)} {...props} />;
}
