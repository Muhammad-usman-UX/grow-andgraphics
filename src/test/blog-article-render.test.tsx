import { QueryClient } from "@tanstack/react-query";
import { createMemoryHistory, createRouter, RouterProvider } from "@tanstack/react-router";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { routeTree } from "@/routeTree.gen";

describe("blog article rendering", () => {
  it("renders the article, not the list, for /blog/$slug", async () => {
    const router = createRouter({
      routeTree,
      context: { queryClient: new QueryClient() },
      history: createMemoryHistory({ initialEntries: ["/blog/what-makes-a-logo-work"] }),
    });
    await router.load();
    render(<RouterProvider router={router} />);
    // Article body text from src/lib/blog.ts; the list shows only excerpts.
    expect(await screen.findByText(/A logo has one job first/)).toBeInTheDocument();
    // The list heading must not be there.
    expect(screen.queryByText(/Notes from the/)).not.toBeInTheDocument();
  });
});
