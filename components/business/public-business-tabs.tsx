"use client";

import { useState } from "react";
import { Tabs } from "@/components/ui/tabs";
import { AIChatWidget } from "@/components/receptionist/ai-chat-widget";
import { PublicBookingForm } from "@/components/booking/public-booking-form";
import { CustomerBookingPortal } from "@/components/booking/customer-booking-portal";
import type { BusinessCategory, ResourceItem, ServiceItem } from "@/types/domain";

export function PublicBusinessTabs({
  slug,
  category,
  resources,
  services,
  personaName,
  welcomeEn,
  welcomeHi,
  supportedLanguages,
  aiEnabled,
}: {
  slug: string;
  category: BusinessCategory;
  resources: ResourceItem[];
  services: ServiceItem[];
  personaName: string;
  welcomeEn: string;
  welcomeHi: string;
  supportedLanguages: string[];
  aiEnabled: boolean;
}) {
  const [tab, setTab] = useState(aiEnabled ? "ai" : "book");

  return (
    <div className="space-y-4">
      <Tabs
        value={tab}
        onValueChange={setTab}
        items={[
          ...(aiEnabled ? [{ value: "ai", label: "AI Receptionist (EN / HI)" }] : []),
          { value: "book", label: "Book Directly" },
          { value: "manage", label: "Manage My Booking" },
        ]}
      />

      {tab === "ai" && aiEnabled && (
        <AIChatWidget
          businessSlug={slug}
          personaName={personaName}
          welcomeEn={welcomeEn}
          welcomeHi={welcomeHi}
          supportedLanguages={supportedLanguages}
        />
      )}

      {tab === "book" && (
        <PublicBookingForm
          businessSlug={slug}
          category={category}
          resources={resources}
          services={services}
        />
      )}

      {tab === "manage" && <CustomerBookingPortal businessSlug={slug} />}
    </div>
  );
}
