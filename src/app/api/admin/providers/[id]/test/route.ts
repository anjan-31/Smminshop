import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { retryPendingProviderOrders } from "@/lib/orders";
import { fetchProviderBalance } from "@/lib/providerClient";
import { isValidObjectId } from "@/lib/utils";
import { Provider } from "@/models";

export async function POST(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  if (!isValidObjectId(id)) {
    return NextResponse.json({ error: "Invalid provider ID" }, { status: 400 });
  }

  const provider = await Provider.findById(id);
  if (!provider) {
    return NextResponse.json({ error: "Provider not found" }, { status: 404 });
  }

  try {
    const res = await fetchProviderBalance(provider);
    let retryMsg = "";
    let autoRetry = { checked: 0, dispatched: 0, stillWaiting: 0, failed: 0 };
    if (res.balance > 0) {
      autoRetry = await retryPendingProviderOrders({
        providerId: provider._id,
        limit: 50,
      }).catch(() => autoRetry);
      if (autoRetry.dispatched > 0) {
        retryMsg = ` Auto-placed ${autoRetry.dispatched} pending order(s)!`;
      } else if (autoRetry.stillWaiting > 0) {
        retryMsg = ` ${autoRetry.stillWaiting} order(s) still need more balance.`;
      }
    }
    return NextResponse.json({
      ok: true,
      balance: res.balance,
      currency: res.currency,
      autoRetry,
      message: `Connected! Provider balance: ${res.balance} ${res.currency}.${retryMsg}`,
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Connection failed";
    provider.lastStatus = `Error: ${msg}`;
    provider.lastSyncAt = new Date();
    await provider.save();
    return NextResponse.json({ error: msg }, { status: 502 });
  }
}
