import Link from "next/link";
import { logOut } from "@/features/auth/actions";
import { getViewer } from "@/features/auth/queries";
import { Disclosure } from "./disclosure";
import { Chevron, Mark } from "./icons";
import { NavLink, PhoneMenu } from "./site-nav";
import { menuItem, menuPanel } from "./styles";

export async function SiteHeader() {
  const viewer = await getViewer();
  const links = viewer
    ? [
        { href: "/courses", label: "Courses" },
        viewer.role === "instructor"
          ? { href: "/studio", label: "Studio" }
          : { href: "/my-learning", label: "My Learning" },
      ]
    : [
        { href: "/courses", label: "Courses" },
        { href: "/login", label: "Log in" },
        { href: "/signup", label: "Sign up" },
      ];

  const account = (item: string) => (
    <>
      {viewer?.role === "instructor" ? <Link href="/studio/profile" className={item}>Your profile</Link> : null}
      <form action={logOut}><button type="submit" className={item}>Log out</button></form>
    </>
  );

  return (
    <header className="border-b border-border bg-card">
      <div className="page relative flex min-h-17 items-center justify-between gap-4">
        <Link href="/" className="flex min-h-11 items-center gap-2 font-heading text-[1.375rem] font-semibold">
          <Mark />
          Learncairn
        </Link>
        <nav aria-label="Main" className="hidden items-center gap-2 sm:flex">
          {links.map((link, index) => (
            <NavLink key={link.href} {...link} last={!viewer && index === links.length - 1} />
          ))}
          {viewer ? (
            <Disclosure
              trigger={
                <>
                  <span className="max-w-40 truncate">{viewer.displayName}</span>
                  <Chevron className="size-4" />
                </>
              }
              triggerClassName="flex min-h-11 items-center gap-2 rounded-control border border-border bg-card px-3 hover:border-primary"
              panelClassName={menuPanel}
            >
              {account(menuItem)}
            </Disclosure>
          ) : null}
        </nav>
        <PhoneMenu key={viewer?.id ?? "visitor"}>
          <nav aria-label="Main" className="page flex flex-col py-2">
            {links.map((link) => (
              <NavLink key={link.href} {...link} stacked />
            ))}
            {viewer ? (
              <div className="mt-2 border-t border-border pt-2">
                <p className="text-small text-muted">Signed in as {viewer.displayName}</p>
                {account("flex min-h-11 w-full items-center text-left font-bold text-primary")}
              </div>
            ) : null}
          </nav>
        </PhoneMenu>
      </div>
    </header>
  );
}
