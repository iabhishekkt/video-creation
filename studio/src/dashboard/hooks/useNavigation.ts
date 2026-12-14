import { useCallback, useEffect, useRef, useState } from "react";

export type StudioPageId =
  | "landing"
  | "projects"
  | "hub"
  | "director"
  | "cast"
  | "render"
  | "vault"
  | "settings";

const FALLBACK_PARENT: Record<StudioPageId, StudioPageId> = {
  landing: "landing",
  projects: "landing",
  hub: "projects",
  director: "hub",
  cast: "hub",
  render: "director",
  vault: "hub",
  settings: "projects",
};

const PAGE_LABELS: Record<StudioPageId, string> = {
  landing: "Home",
  projects: "Projects",
  hub: "Story Overview",
  director: "Storyboard",
  cast: "Cast & Sets",
  render: "Publish",
  vault: "Story Bible",
  settings: "API Keys",
};

const VALID_PAGES = new Set<StudioPageId>([
  "landing",
  "projects",
  "hub",
  "director",
  "cast",
  "render",
  "vault",
  "settings",
]);

function readInitialPage(): StudioPageId {
  try {
    const view = new URLSearchParams(window.location.search).get("view") as StudioPageId | null;
    if (view && VALID_PAGES.has(view)) return view;
  } catch {
    // ignore
  }
  return "landing";
}

export function useNavigation(options?: {
  onBeforeLeave?: (from: StudioPageId, to: StudioPageId) => Promise<void> | void;
}) {
  const [page, setPageRaw] = useState<StudioPageId>(readInitialPage);
  const [historyStack, setHistoryStack] = useState<StudioPageId[]>(() => [readInitialPage()]);
  const stackRef = useRef<StudioPageId[]>(historyStack);
  stackRef.current = historyStack;
  const pageRef = useRef<StudioPageId>(page);
  pageRef.current = page;
  const onBeforeLeaveRef = useRef(options?.onBeforeLeave);
  onBeforeLeaveRef.current = options?.onBeforeLeave;

  const syncBrowserUrl = useCallback((nextPage: StudioPageId, push: boolean) => {
    try {
      const url = new URL(window.location.href);
      if (nextPage === "landing") url.searchParams.delete("view");
      else url.searchParams.set("view", nextPage);
      const nextUrl = `${url.pathname}${url.search}${url.hash}`;
      if (push) window.history.pushState({ rinoshekPage: nextPage }, "", nextUrl);
      else window.history.replaceState({ rinoshekPage: nextPage }, "", nextUrl);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    syncBrowserUrl(pageRef.current, false);
    const onPop = (ev: PopStateEvent) => {
      const statePage = ev.state?.rinoshekPage as StudioPageId | undefined;
      const target = statePage && VALID_PAGES.has(statePage) ? statePage : readInitialPage();
      setPageRaw(target);
      setHistoryStack((prev) => {
        const idx = prev.lastIndexOf(target);
        if (idx >= 0) return prev.slice(0, idx + 1);
        return [...prev.slice(-14), target];
      });
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, [syncBrowserUrl]);

  const navigate = useCallback(
    async (dest: StudioPageId, opts?: { replace?: boolean }) => {
      const current = pageRef.current;
      if (current === dest) return;
      if (onBeforeLeaveRef.current) {
        await onBeforeLeaveRef.current(current, dest);
      }
      setPageRaw(dest);
      setHistoryStack((prev) => {
        if (opts?.replace) {
          return [...prev.slice(0, -1), dest];
        }
        return prev[prev.length - 1] === dest ? prev : [...prev.slice(-19), dest];
      });
      syncBrowserUrl(dest, !opts?.replace);
    },
    [syncBrowserUrl]
  );

  const previousTarget: StudioPageId =
    historyStack.length > 1
      ? historyStack[historyStack.length - 2]
      : FALLBACK_PARENT[page];

  const goBack = useCallback(async () => {
    const cur = pageRef.current;
    const stack = stackRef.current;
    const target = stack.length > 1 ? stack[stack.length - 2] : FALLBACK_PARENT[cur];
    if (target === cur && cur === "landing") return;
    if (onBeforeLeaveRef.current) {
      await onBeforeLeaveRef.current(cur, target);
    }
    setPageRaw(target);
    setHistoryStack((prev) => (prev.length > 1 ? prev.slice(0, -1) : [target]));
    syncBrowserUrl(target, false);
  }, [syncBrowserUrl]);

  return {
    page,
    historyStack,
    previousTarget,
    previousLabel: PAGE_LABELS[previousTarget],
    canGoBack: page !== "landing",
    navigate,
    goBack,
  };
}
