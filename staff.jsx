import { createFileRoute } from "@tanstack/react-router";
import AppShell from "@/components/AppShell";
import MemberList from "@/components/MemberList";

export const Route = createFileRoute("/staff")({
  head: () => ({ meta: [{ title: "Staff & Teachers — Paragon Public High School" }] }),
  component: () => (
    <AppShell title="Staff & Teachers" subtitle="Teacher / staff records, salary & photos" back>
      <MemberList mode="STAFF" />
    </AppShell>
  ),
});