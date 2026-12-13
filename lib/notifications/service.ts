import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { isServiceRoleConfigured } from "@/lib/supabase/config";

export type NotificationEventType =
  | "BOOKING_CREATED"
  | "BOOKING_CONFIRMED"
  | "BOOKING_PENDING_APPROVAL"
  | "BOOKING_REJECTED"
  | "BOOKING_CANCELLED"
  | "BOOKING_RESCHEDULED"
  | "APPOINTMENT_REMINDER";

export interface DispatchNotificationInput {
  businessId: string;
  bookingId?: string | null;
  recipientType: "OWNER" | "CUSTOMER" | "STAFF";
  recipientEmail?: string | null;
  recipientPhone?: string | null;
  eventType: NotificationEventType;
  title: string;
  body: string;
  sendEmail?: boolean;
  sendWhatsApp?: boolean;
}

export interface NotificationDispatchResult {
  inAppRecorded: boolean;
  emailStatus: "SENT" | "FAILED" | "SKIPPED";
  emailError?: string;
  whatsappStatus: "SENT" | "FAILED" | "SKIPPED";
  whatsappError?: string;
}

async function sendEmailViaResend(
  to: string,
  subject: string,
  text: string
): Promise<{ ok: boolean; id?: string; error?: string }> {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM || "Smart Reception <notifications@smartreception.app>";
  if (!apiKey) {
    return {
      ok: false,
      error: "RESEND_API_KEY is not configured; email was not transmitted.",
    };
  }

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: [to],
        subject,
        text,
      }),
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      return {
        ok: false,
        error: data?.message || `Email provider returned HTTP ${res.status}`,
      };
    }
    return { ok: true, id: data?.id };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Email network error",
    };
  }
}

async function sendWhatsAppViaWebhookOrMeta(
  toPhone: string,
  body: string
): Promise<{ ok: boolean; id?: string; error?: string }> {
  const token = process.env.WHATSAPP_CLOUD_API_TOKEN;
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;
  if (!token || !phoneNumberId) {
    return {
      ok: false,
      error: "WhatsApp Cloud API credentials are not configured.",
    };
  }

  try {
    const res = await fetch(
      `https://graph.facebook.com/v20.0/${phoneNumberId}/messages`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          messaging_product: "whatsapp",
          to: toPhone.replace(/[^\d]/g, ""),
          type: "text",
          text: { body },
        }),
      }
    );

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      return {
        ok: false,
        error: data?.error?.message || `WhatsApp API HTTP ${res.status}`,
      };
    }
    return { ok: true, id: data?.messages?.[0]?.id };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "WhatsApp delivery failed",
    };
  }
}

export async function dispatchNotification(
  input: DispatchNotificationInput
): Promise<NotificationDispatchResult> {
  const result: NotificationDispatchResult = {
    inAppRecorded: false,
    emailStatus: "SKIPPED",
    whatsappStatus: "SKIPPED",
  };

  if (!isServiceRoleConfigured()) {
    return result;
  }

  const supabase = createAdminSupabaseClient();

  // 1. Always log in-app notification for business dashboard visibility
  const { error: inAppErr } = await supabase.from("notifications").insert({
    business_id: input.businessId,
    booking_id: input.bookingId ?? null,
    recipient_type: input.recipientType,
    recipient_contact: input.recipientEmail || input.recipientPhone || null,
    channel: "IN_APP",
    event_type: input.eventType,
    title: input.title,
    body: input.body,
    status: "SENT",
    sent_at: new Date().toISOString(),
  });
  result.inAppRecorded = !inAppErr;

  // 2. Email delivery (only marked SENT when provider confirms)
  if (input.sendEmail && input.recipientEmail) {
    const emailRes = await sendEmailViaResend(
      input.recipientEmail,
      input.title,
      input.body
    );
    result.emailStatus = emailRes.ok ? "SENT" : "FAILED";
    result.emailError = emailRes.error;

    await supabase.from("notifications").insert({
      business_id: input.businessId,
      booking_id: input.bookingId ?? null,
      recipient_type: input.recipientType,
      recipient_contact: input.recipientEmail,
      channel: "EMAIL",
      event_type: input.eventType,
      title: input.title,
      body: input.body,
      status: emailRes.ok ? "SENT" : "FAILED",
      provider_message_id: emailRes.id ?? null,
      error_message: emailRes.error ?? null,
      sent_at: emailRes.ok ? new Date().toISOString() : null,
    });
  }

  // 3. WhatsApp-ready delivery (only marked SENT when provider confirms)
  if (input.sendWhatsApp && input.recipientPhone) {
    const waRes = await sendWhatsAppViaWebhookOrMeta(
      input.recipientPhone,
      `${input.title}\n\n${input.body}`
    );
    result.whatsappStatus = waRes.ok ? "SENT" : "FAILED";
    result.whatsappError = waRes.error;

    await supabase.from("notifications").insert({
      business_id: input.businessId,
      booking_id: input.bookingId ?? null,
      recipient_type: input.recipientType,
      recipient_contact: input.recipientPhone,
      channel: "WHATSAPP",
      event_type: input.eventType,
      title: input.title,
      body: input.body,
      status: waRes.ok ? "SENT" : "FAILED",
      provider_message_id: waRes.id ?? null,
      error_message: waRes.error ?? null,
      sent_at: waRes.ok ? new Date().toISOString() : null,
    });
  }

  return result;
}
