import type { ReactNode } from "react";
/** Remounted on every navigation, which replays the page transition. */
export default function Template({ children }: { children: ReactNode }) { return <div className="page-in">{children}</div>; }
