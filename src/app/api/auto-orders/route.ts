import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import {
  calculateAutoOrderPlan,
  executeAutoOrderRun,
} from "@/lib/autoOrders";
import { formatInr, sanitizeLink } from "@/lib/utils";
import { createNotification, debitWalletAtomic } from "@/lib/wallet";
import { AutoOrder, Service } from "@/models";

const createAutoOrderSchema = z.object({
  serviceId: z.string().trim().min(1, "Please select a service."),
  link: z.string().trim().min(5, "Please enter a valid target link."),
  quantityPerRun: z.coerce.number().int().min(1),
  intervalMinutes: z.coerce.number().int().min(15).max(10080).default(60),
  startAt: z.string().trim().min(1, "Please select a start time."),
  endAt: z.string().trim().min(1, "Please select an end time."),
});

export async function GET() {
  const auth = await requireUser();
  if (!auth.ok) return auth.response;

  const autoOrders = await AutoOrder.find({ userId: auth.ctx.user._id })
    .sort({ createdAt: -1 })
    .limit(50)
    .lean();

  return NextResponse.json({ autoOrders });
}

export async function POST(req: NextRequest) {
  const auth = await requireUser();
  if (!auth.ok) return auth.response;

  try {
    const body = await req.json();
    const parsed = createAutoOrderSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid auto-order details." },
        { status: 400 }
      );
    }

    const cleanLink = sanitizeLink(parsed.data.link);
    if (!cleanLink) {
      return NextResponse.json(
        { error: "Please enter a valid public URL (http/https)." },
        { status: 400 }
      );
    }

    const startAt = new Date(parsed.data.startAt);
    const endAt = new Date(parsed.data.endAt);
    if (Number.isNaN(startAt.getTime()) || Number.isNaN(endAt.getTime())) {
      return NextResponse.json(
        { error: "Invalid start or end date/time." },
        { status: 400 }
      );
    }

    const svcLookup = /^\d+$/.test(parsed.data.serviceId)
      ? { serviceId: Number(parsed.data.serviceId) }
      : { _id: parsed.data.serviceId };
    const service = await Service.findOne(svcLookup);
    if (!service || service.status !== "active") {
      return NextResponse.json(
        { error: "Selected service is unavailable." },
        { status: 404 }
      );
    }

    if (service.type === "custom_comments") {
      return NextResponse.json(
        { error: "Auto Order is not supported for custom comment services." },
        { status: 400 }
      );
    }
    if (parsed.data.quantityPerRun < service.minQuantity) {
      return NextResponse.json(
        { error: `Minimum quantity per run is ${service.minQuantity}.` },
        { status: 400 }
      );
    }
    if (parsed.data.quantityPerRun > service.maxQuantity) {
      return NextResponse.json(
        { error: `Maximum quantity per run is ${service.maxQuantity}.` },
        { status: 400 }
      );
    }

    const plan = calculateAutoOrderPlan({
      pricePer1000: service.pricePer1000,
      quantityPerRun: parsed.data.quantityPerRun,
      intervalMinutes: parsed.data.intervalMinutes,
      startAt,
      endAt,
    });

    if (!plan.valid) {
      return NextResponse.json({ error: plan.error }, { status: 400 });
    }

    // Debit full upfront total atomically from wallet
    const intervalLabel =
      parsed.data.intervalMinutes >= 60 && parsed.data.intervalMinutes % 60 === 0
        ? `${parsed.data.intervalMinutes / 60}h`
        : `${parsed.data.intervalMinutes}m`;

    // Admin accounts have unlimited free Auto Orders (skip wallet debit)
    const isAdminUser = auth.ctx.user.role === "admin";
    let balanceAfter: number | undefined;

    if (!isAdminUser) {
      const debit = await debitWalletAtomic({
        userId: auth.ctx.user._id,
        amount: plan.totalPrepaid,
        type: "order_debit",
        description: `Auto Order: ${service.name} (${plan.totalRuns} runs × ${parsed.data.quantityPerRun} every ${intervalLabel})`,
        metadata: {
          serviceId: service.serviceId,
          totalRuns: plan.totalRuns,
          intervalMinutes: parsed.data.intervalMinutes,
          startAt: startAt.toISOString(),
          endAt: endAt.toISOString(),
        },
      });

      if (!debit) {
        return NextResponse.json(
          {
            error: `Insufficient wallet balance. Need ${formatInr(plan.totalPrepaid)} upfront for ${plan.totalRuns} scheduled runs.`,
          },
          { status: 402 }
        );
      }
      balanceAfter = debit.wallet.balance;
    }

    const autoOrder = await AutoOrder.create({
      userId: auth.ctx.user._id,
      serviceId: service._id,
      publicServiceId: service.serviceId,
      providerServiceId: service.providerServiceId || "",
      serviceName: service.name,
      platform: service.platform,
      link: cleanLink,
      quantityPerRun: parsed.data.quantityPerRun,
      intervalMinutes: parsed.data.intervalMinutes,
      startAt,
      endAt,
      nextRunAt: startAt,
      totalRuns: plan.totalRuns,
      runsCompleted: 0,
      pricePerRun: plan.pricePerRun,
      totalPrepaid: plan.totalPrepaid,
      refundedAmount: 0,
      status: "active",
      orderNumbers: [],
    });

    // Trigger Run #1 immediately if startAt has already arrived
    let firstRun: { executed: boolean; orderNumber?: number } | null = null;
    if (startAt.getTime() <= Date.now() + 60_000) {
      firstRun = await executeAutoOrderRun(autoOrder._id);
    }

    await createNotification({
      userId: auth.ctx.user._id,
      type: "order",
      title: "Auto Order Activated",
      message: `${plan.totalRuns} runs scheduled every ${intervalLabel} for ${service.name}. Total prepaid: ${formatInr(plan.totalPrepaid)}.`,
      link: "/dashboard/new-order?tab=auto-order",
    });

    const fresh = await AutoOrder.findById(autoOrder._id).lean();
    return NextResponse.json(
      {
        autoOrder: fresh,
        firstRun,
        balanceAfter,
        message: firstRun?.executed
          ? `Auto Order active! Run #1 placed as Order #${firstRun.orderNumber} (${plan.totalRuns - 1} remaining).`
          : `Auto Order active! ${plan.totalRuns} runs scheduled starting ${startAt.toLocaleString("en-IN")}.`,
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("[API:AutoOrders:POST]", err);
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Unable to create Auto Order.",
      },
      { status: 500 }
    );
  }
}
