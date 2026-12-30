import { createRouter } from "@tanstack/react-router";
import { createIsomorphicFn } from "@tanstack/react-start";
import { getRequestHeader } from "@tanstack/react-start/server";
import { routeTree } from "./routeTree.gen";

const requestNonce = createIsomorphicFn()
  .server(() => getRequestHeader("x-arpoflow-script-nonce"))
  .client(() => document.querySelector<HTMLMetaElement>('meta[property="csp-nonce"]')?.content);

const previewBasepath = createIsomorphicFn()
  .server(() => "/")
  .client(() => {
    const [label] = location.hostname.split(".");
    if (!/^preview-[a-f0-9]{32}$/u.test(label ?? "")) return "/";
    const [, platform, mode, token, version] = location.pathname.split("/");
    if (platform !== "_af" || mode !== "s") return "/";
    if (!/^[a-z0-9_-]{16,128}$/u.test(token ?? "") || !/^[A-Za-z0-9_-]{1,128}$/u.test(version ?? "")) return "/";
    return ["", platform, mode, token, version].join("/");
  });

export function getRouter() {
  const nonce = requestNonce();
  const prefix = previewBasepath();
  return createRouter({
    routeTree,
    ssr: nonce ? { nonce } : {},
    ...(prefix === "/" ? {} : {
      rewrite: {
        input: ({ url }) => {
          if (url.pathname === prefix) url.pathname = "/";
          else if (url.pathname.startsWith(prefix + "/")) url.pathname = url.pathname.slice(prefix.length);
          return url;
        },
        output: ({ url }) => {
          if (url.origin === location.origin && !url.pathname.startsWith("/_af/"))
            url.pathname = prefix + url.pathname;
          return url;
        },
      },
    }),
  });
}

declare module "@tanstack/react-router" {
  interface Register {
    router: ReturnType<typeof getRouter>;
    server: {
      requestContext: {
        appData: {
          session(): Promise<Response>;
          collection(name: string, page?: { limit?: number; offset?: number }): Promise<Response>;
          slots(name: string): Promise<Response>;
          availability(name: string, sku: string): Promise<Response>;
          submit(name: string, body: { data: Record<string, unknown>; idempotencyKey: string; turnstileToken?: string }): Promise<Response>;
          book(name: string, body: { slotId: string; idempotencyKey: string }): Promise<Response>;
        };
      };
    };
  }
}
