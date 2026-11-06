import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { LogOut } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { listOrders, updateOrderStatus } from "@/lib/orders.functions";
import { formatPkr } from "@/lib/products";

export const Route = createFileRoute("/_authenticated/admin")({
  head: () => ({
    meta: [{ title: "Orders — Grow & Graphics admin" }, { name: "robots", content: "noindex" }],
  }),
  component: AdminPage,
});

const ORDER_STATUSES = ["New", "In progress", "Delivered", "Cancelled"] as const;

function AdminPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [paymentFilter, setPaymentFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");

  const { data: orders, error, isLoading } = useQuery({
    queryKey: ["admin-orders"],
    queryFn: () => listOrders(),
    retry: false,
  });

  const filtered = useMemo(
    () =>
      (orders ?? []).filter(
        (o) =>
          (paymentFilter === "all" || o.payment_status === paymentFilter) &&
          (statusFilter === "all" || o.order_status === statusFilter),
      ),
    [orders, paymentFilter, statusFilter],
  );

  async function signOut() {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  }

  async function setStatus(id: string, orderStatus: string) {
    await updateOrderStatus({ data: { id, orderStatus: orderStatus as (typeof ORDER_STATUSES)[number] } });
    queryClient.invalidateQueries({ queryKey: ["admin-orders"] });
  }

  if (error) {
    return (
      <section className="mx-auto max-w-xl px-5 py-32 text-center">
        <h1 className="text-3xl font-extrabold">This area is for the studio only.</h1>
        <p className="mt-3 text-muted-foreground">You're signed in, but this account doesn't have admin access.</p>
        <button onClick={signOut} className="btn-outline mt-6">Sign out</button>
      </section>
    );
  }

  const selectCls = "rounded-full border border-border bg-card px-4 py-2 text-sm font-semibold outline-none";

  return (
    <section className="mx-auto max-w-7xl px-5 py-12 md:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="eyebrow">Admin</p>
          <h1 className="mt-2 text-3xl font-extrabold">Orders</h1>
        </div>
        <button onClick={signOut} className="btn-outline">
          <LogOut className="h-4 w-4" /> Sign out
        </button>
      </div>

      <div className="mt-8 flex flex-wrap gap-3">
        <select value={paymentFilter} onChange={(e) => setPaymentFilter(e.target.value)} aria-label="Filter by payment status" className={selectCls}>
          <option value="all">All payments</option>
          <option value="pending">Pending</option>
          <option value="paid">Paid</option>
        </select>
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} aria-label="Filter by order status" className={selectCls}>
          <option value="all">All statuses</option>
          {ORDER_STATUSES.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
      </div>

      {isLoading ? (
        <p className="mt-12 text-muted-foreground">Loading orders…</p>
      ) : filtered.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-dashed border-border p-16 text-center text-muted-foreground">
          No orders match that filter yet.
        </div>
      ) : (
        <div className="mt-8 overflow-x-auto rounded-2xl border border-border bg-card">
          <table className="w-full min-w-[900px] text-left text-sm">
            <thead>
              <tr className="border-b border-border text-xs uppercase tracking-wider text-muted-foreground">
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Product</th>
                <th className="px-4 py-3">Agent Help</th>
                <th className="px-4 py-3">Total</th>
                <th className="px-4 py-3">Payment</th>
                <th className="px-4 py-3">Order status</th>
                <th className="px-4 py-3">Date</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((o) => (
                <tr key={o.id} className="border-b border-border last:border-0">
                  <td className="px-4 py-3">
                    <p className="font-semibold">{o.customer_name}</p>
                    <p className="text-xs text-muted-foreground">{o.customer_email}</p>
                    <p className="text-xs text-muted-foreground">{o.customer_whatsapp}</p>
                  </td>
                  <td className="px-4 py-3">{o.product_name}</td>
                  <td className="px-4 py-3">{o.agent_help ? "Yes" : "No"}</td>
                  <td className="px-4 py-3 font-semibold">{formatPkr(o.total_pkr)}</td>
                  <td className="px-4 py-3">
                    <span
                      className={`rounded-full px-3 py-1 text-xs font-bold ${
                        o.payment_status === "paid" ? "bg-accent text-accent-foreground" : "bg-secondary text-muted-foreground"
                      }`}
                    >
                      {o.payment_status}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <select
                      value={o.order_status}
                      onChange={(e) => setStatus(o.id, e.target.value)}
                      aria-label={`Order status for ${o.customer_name}`}
                      className="rounded-lg border border-border bg-card px-2 py-1 text-sm outline-none"
                    >
                      {ORDER_STATUSES.map((s) => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">
                    {new Date(o.created_at).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
